import { AuthPrincipalService } from 'core/auth/auth-principal.service';
import { Role } from 'domain/enums/role.enum';
import { StorageService } from 'infrastructure/storage';
import { CityService } from 'modules/cities/services/city.service';
import { SessionService } from 'modules/sessions/services/session.service';

import { CompleteUserProfileDto } from '../dto/complete-user-profile.dto';
import { UserEntity } from '../entities/user.entity';
import { Gender } from '../enums/gender.enum';
import { UserRepository } from '../repositories/user.repository';
import { UserService } from './user.service';

describe('UserService', () => {
  const user = {
    id: 1,
    phone: '+963936000001',
    isActive: true,
    isProfileCompleted: false,
    photoKey: 'public/avatars/users/old.jpeg',
  } as UserEntity;
  let saved: UserEntity;
  const profile: CompleteUserProfileDto = {
    firstName: 'Sami',
    lastName: 'Haddad',
    gender: Gender.MALE,
    birthDate: '1990-05-10',
    cityId: 3,
  };

  const repository = {
    findPage: jest.fn(),
    findById: jest.fn(),
    findByPhone: jest.fn(),
    existsByPhone: jest.fn(),
    create: jest.fn((data: object) => Promise.resolve({ id: 2, ...data })),
    update: jest.fn((_id: number, changes: Partial<UserEntity>) => {
      saved = { ...saved, ...changes };
      return Promise.resolve();
    }),
  };
  const cityService = { assertExists: jest.fn() };
  const sessionService = { closeAll: jest.fn().mockResolvedValue(undefined) };
  const storageService = {
    upload: jest.fn(),
    discard: jest.fn().mockResolvedValue(undefined),
    getAccessUrl: jest.fn((key: string) => Promise.resolve({ url: `https://cdn/${key}` })),
  };
  const principals = {
    register: jest.fn(),
    invalidate: jest.fn().mockResolvedValue(undefined),
  };
  const service = new UserService(
    repository as unknown as UserRepository,
    cityService as unknown as CityService,
    sessionService as unknown as SessionService,
    storageService as unknown as StorageService,
    principals as unknown as AuthPrincipalService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    saved = { ...user };
    repository.findById.mockImplementation(() => Promise.resolve(saved));
    repository.existsByPhone.mockResolvedValue(false);
    cityService.assertExists.mockResolvedValue(undefined);
  });

  it('answers for the accounts of the user role', async () => {
    service.onModuleInit();
    expect(principals.register).toHaveBeenCalledWith(Role.USER, service);

    await expect(service.findPrincipalById(1)).resolves.toEqual({
      id: 1,
      role: Role.USER,
      isActive: true,
      isProfileCompleted: false,
    });
    repository.findById.mockResolvedValue(null);
    await expect(service.findPrincipalById(9)).resolves.toBeNull();
    await expect(service.findByIdOrFail(9)).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
  });

  it('creates an account for a phone the first time only', async () => {
    repository.findByPhone.mockResolvedValueOnce(user);
    await expect(service.findOrCreateByPhone(user.phone)).resolves.toBe(user);
    expect(repository.create).not.toHaveBeenCalled();

    repository.findByPhone.mockResolvedValueOnce(null);
    await service.findOrCreateByPhone('+963936000002');
    expect(repository.create).toHaveBeenCalledWith({ phone: '+963936000002' });
  });

  describe('completeProfile', () => {
    it('saves the profile and refreshes what the guards know about the user', async () => {
      await expect(service.completeProfile(1, profile)).resolves.toMatchObject({
        ...profile,
        isProfileCompleted: true,
      });
      expect(principals.invalidate).toHaveBeenCalledWith(Role.USER, 1);
    });

    it('happens once', async () => {
      saved.isProfileCompleted = true;

      await expect(service.completeProfile(1, profile)).rejects.toMatchObject({
        code: 'USER_PROFILE_ALREADY_COMPLETED',
      });
    });
  });

  it('checks the city of an update only when it changes', async () => {
    await service.updateProfile(1, { firstName: 'Rami' });
    expect(cityService.assertExists).not.toHaveBeenCalled();

    await service.updateProfile(1, { cityId: 3 });
    expect(cityService.assertExists).toHaveBeenCalledWith(3);
  });

  describe('updatePhoto', () => {
    it('removes the old photo only after the new one is saved', async () => {
      const steps: string[] = [];
      storageService.upload.mockImplementation(() => {
        steps.push('upload');
        return Promise.resolve({ key: 'public/avatars/users/new.jpeg' });
      });
      repository.update.mockImplementationOnce(() => {
        steps.push('save');
        return Promise.resolve();
      });
      storageService.discard.mockImplementationOnce((key: string) => {
        steps.push(`discard ${key}`);
        return Promise.resolve();
      });

      await service.updatePhoto(1, undefined);

      expect(steps).toEqual(['upload', 'save', 'discard public/avatars/users/old.jpeg']);
      // Only the photo: the account may have been deactivated during the upload.
      expect(repository.update).toHaveBeenCalledWith(1, {
        photoKey: 'public/avatars/users/new.jpeg',
      });
    });

    it('keeps the old photo when saving fails', async () => {
      storageService.upload.mockResolvedValue({ key: 'new' });
      repository.update.mockRejectedValueOnce(new Error('offline'));

      await expect(service.updatePhoto(1, undefined)).rejects.toThrow('offline');
      expect(storageService.discard).not.toHaveBeenCalled();
    });
  });

  describe('administration', () => {
    it('creates a user whose profile is complete', async () => {
      const dto = { ...profile, phone: '+963936000009' };

      await expect(service.create(dto)).resolves.toMatchObject({ isProfileCompleted: true });

      repository.existsByPhone.mockResolvedValue(true);
      await expect(service.create(dto)).rejects.toMatchObject({ code: 'USER_PHONE_TAKEN' });
    });

    it('signs a deactivated user out everywhere, at once', async () => {
      await expect(service.deactivate(1)).resolves.toMatchObject({ isActive: false });

      expect(principals.invalidate).toHaveBeenCalledWith(Role.USER, 1);
      expect(sessionService.closeAll).toHaveBeenCalledWith(Role.USER, 1);
    });

    it('reactivates a user', async () => {
      await expect(service.activate(1)).resolves.toMatchObject({ isActive: true });

      expect(principals.invalidate).toHaveBeenCalledWith(Role.USER, 1);
    });
  });

  it('builds a response with the link of the photo, or without one', async () => {
    await expect(service.buildResponseDto(user)).resolves.toMatchObject({
      role: Role.USER,
      photoUrl: 'https://cdn/public/avatars/users/old.jpeg',
    });
    await expect(service.buildResponseDto({ ...user, photoKey: null })).resolves.toMatchObject({
      photoUrl: null,
    });
  });
});

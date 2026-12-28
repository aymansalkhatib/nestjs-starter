import { AuthPrincipalService } from 'core/auth/auth-principal.service';
import { PasswordService } from 'core/auth/password.service';
import { Role } from 'domain/enums/role.enum';
import { StorageService } from 'infrastructure/storage';
import { SessionService } from 'modules/sessions/services/session.service';

import { AdminEntity } from '../entities/admin.entity';
import { AdminRepository } from '../repositories/admin.repository';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  const admin = {
    id: 1,
    username: 'admin',
    isActive: true,
    photoKey: null,
    passwordChangedAt: null,
  } as AdminEntity;
  let saved: AdminEntity;
  const repository = {
    findById: jest.fn(),
    findWithPassword: jest.fn(),
    existsByUsername: jest.fn(),
    update: jest.fn((_id: number, changes: Partial<AdminEntity>) => {
      saved = { ...saved, ...changes };
      return Promise.resolve();
    }),
  };
  const passwords = {
    hash: jest.fn((password: string) => Promise.resolve(`hash of ${password}`)),
    verify: jest.fn((password: string, hash?: string) =>
      Promise.resolve(hash === `hash of ${password}`),
    ),
  };
  const sessionService = { closeAll: jest.fn().mockResolvedValue(undefined) };
  const storageService = { upload: jest.fn(), discard: jest.fn(), getAccessUrl: jest.fn() };
  const principals = {
    register: jest.fn(),
    invalidate: jest.fn().mockResolvedValue(undefined),
  };
  const service = new AdminService(
    repository as unknown as AdminRepository,
    passwords as unknown as PasswordService,
    sessionService as unknown as SessionService,
    storageService as unknown as StorageService,
    principals as unknown as AuthPrincipalService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    saved = { ...admin };
    repository.findById.mockImplementation(() => Promise.resolve(saved));
    repository.findWithPassword.mockResolvedValue({ ...admin, passwordHash: 'hash of current' });
    repository.existsByUsername.mockResolvedValue(false);
  });

  it('answers for the accounts of the admin role', async () => {
    service.onModuleInit();
    expect(principals.register).toHaveBeenCalledWith(Role.ADMIN, service);

    await expect(service.findPrincipalById(1)).resolves.toEqual({
      id: 1,
      role: Role.ADMIN,
      isActive: true,
      tokensValidFrom: undefined,
    });
    repository.findById.mockResolvedValue(null);
    await expect(service.findPrincipalById(9)).resolves.toBeNull();
    await expect(service.findByIdOrFail(9)).rejects.toMatchObject({ code: 'ADMIN_NOT_FOUND' });
  });

  describe('findByCredentials', () => {
    it('returns the admin for the right password only', async () => {
      await expect(service.findByCredentials('admin', 'current')).resolves.toMatchObject({ id: 1 });
      await expect(service.findByCredentials('admin', 'wrong')).resolves.toBeNull();
    });

    it('still checks a password for an unknown username, to take the same time', async () => {
      repository.findWithPassword.mockResolvedValue(null);

      await expect(service.findByCredentials('nobody', 'x')).resolves.toBeNull();
      expect(passwords.verify).toHaveBeenCalledWith('x', undefined);
    });
  });

  describe('updateMe', () => {
    it('changes the profile without asking for the password', async () => {
      await expect(service.updateMe(1, { firstName: 'Sara' })).resolves.toMatchObject({
        firstName: 'Sara',
      });

      expect(repository.findWithPassword).not.toHaveBeenCalled();
      expect(sessionService.closeAll).not.toHaveBeenCalled();
    });

    it.each([
      [undefined, 'ADMIN_CURRENT_PASSWORD_REQUIRED'],
      ['wrong', 'ADMIN_CURRENT_PASSWORD_INCORRECT'],
    ])('refuses new credentials with the current password %p', async (currentPassword, code) => {
      await expect(
        service.updateMe(1, { username: 'boss', currentPassword }),
      ).rejects.toMatchObject({ code });
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('saves the hash of a new password and signs the admin out everywhere', async () => {
      await service.updateMe(1, { password: 'new password', currentPassword: 'current' });

      expect(repository.update).toHaveBeenCalledWith(1, {
        passwordHash: 'hash of new password',
        passwordChangedAt: expect.any(Date),
      });
      expect(sessionService.closeAll).toHaveBeenCalledWith(Role.ADMIN, 1);
    });

    it('makes the guards refuse the access tokens issued before a new password', async () => {
      const before = Math.floor(Date.now() / 1000);

      await service.updateMe(1, { password: 'new password', currentPassword: 'current' });

      expect(principals.invalidate).toHaveBeenCalledWith(Role.ADMIN, 1);
      const principal = await service.findPrincipalById(1);
      expect(principal!.tokensValidFrom).toBeGreaterThanOrEqual(before);
    });

    it('refuses a username that is taken, and accepts its own', async () => {
      repository.existsByUsername.mockImplementation((username: string, ignoredId: number) =>
        Promise.resolve(username === 'taken' || ignoredId !== 1),
      );
      const change = (username: string) =>
        service.updateMe(1, { username, currentPassword: 'current' });

      await expect(change('taken')).rejects.toMatchObject({ code: 'ADMIN_USERNAME_TAKEN' });
      await expect(change('admin')).resolves.toMatchObject({ username: 'admin' });
    });
  });

  it('replaces the photo and links to it', async () => {
    storageService.upload.mockResolvedValue({ key: 'public/avatars/admins/new.jpeg' });
    storageService.getAccessUrl.mockResolvedValue({ url: 'https://cdn/new.jpeg' });

    const updated = await service.updatePhoto(1, undefined);

    expect(storageService.discard).toHaveBeenCalledWith(null);
    await expect(service.buildResponseDto(updated)).resolves.toMatchObject({
      role: Role.ADMIN,
      photoUrl: 'https://cdn/new.jpeg',
    });
  });
});

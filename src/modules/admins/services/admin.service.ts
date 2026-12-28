import { Injectable, OnModuleInit } from '@nestjs/common';

import { AuthPrincipal, AuthPrincipalResolver } from 'core/auth/auth-principal.interface';
import { AuthPrincipalService } from 'core/auth/auth-principal.service';
import { PasswordService } from 'core/auth/password.service';
import { AppException } from 'core/exceptions/app.exception';
import { Role } from 'domain/enums/role.enum';
import { StorageService, UploadInput, Visibility } from 'infrastructure/storage';
import { SessionService } from 'modules/sessions/services/session.service';

import { AdminResponseDto } from '../dto/admin-response.dto';
import { UpdateAdminMeDto } from '../dto/update-admin-me.dto';
import { AdminEntity } from '../entities/admin.entity';
import { AdminRepository } from '../repositories/admin.repository';

@Injectable()
export class AdminService implements AuthPrincipalResolver, OnModuleInit {
  constructor(
    private readonly adminRepository: AdminRepository,
    private readonly passwordService: PasswordService,
    private readonly sessionService: SessionService,
    private readonly storageService: StorageService,
    private readonly principals: AuthPrincipalService,
  ) {}

  onModuleInit(): void {
    this.principals.register(Role.ADMIN, this);
  }

  async findPrincipalById(id: number): Promise<AuthPrincipal | null> {
    const admin = await this.adminRepository.findById(id);
    if (!admin) return null;
    const { isActive, passwordChangedAt } = admin;
    return { id, role: Role.ADMIN, isActive, tokensValidFrom: toUnixSeconds(passwordChangedAt) };
  }

  async findByIdOrFail(id: number): Promise<AdminEntity> {
    const admin = await this.adminRepository.findById(id);
    if (!admin) throw AppException.notFound('admin.errors.not_found');
    return admin;
  }

  /** The admin these credentials belong to, or null. */
  async findByCredentials(username: string, password: string): Promise<AdminEntity | null> {
    const admin = await this.adminRepository.findWithPassword({ username });
    const isValid = await this.passwordService.verify(password, admin?.passwordHash);
    return isValid ? admin : null;
  }

  /**
   * Updates the profile, the credentials, or both. New credentials need the current
   * password and sign the admin out everywhere.
   */
  async updateMe(id: number, dto: UpdateAdminMeDto): Promise<AdminEntity> {
    const { currentPassword, password, ...profile } = dto;
    const isChangingCredentials = profile.username !== undefined || password !== undefined;
    if (isChangingCredentials) await this.assertCurrentPassword(id, currentPassword);
    if (profile.username) await this.assertUsernameFree(profile.username, id);

    await this.adminRepository.update(id, {
      ...profile,
      ...(password && {
        passwordHash: await this.passwordService.hash(password),
        passwordChangedAt: new Date(),
      }),
    });
    if (isChangingCredentials) {
      await this.principals.invalidate(Role.ADMIN, id);
      await this.sessionService.closeAll(Role.ADMIN, id);
    }
    return this.findByIdOrFail(id);
  }

  async updatePhoto(id: number, photo: UploadInput | undefined): Promise<AdminEntity> {
    const { photoKey: previousKey } = await this.findByIdOrFail(id);
    const { key: photoKey } = await this.storageService.upload(photo, {
      visibility: Visibility.PUBLIC,
      folder: 'avatars/admins',
    });

    await this.adminRepository.update(id, { photoKey });
    await this.storageService.discard(previousKey);
    return this.findByIdOrFail(id);
  }

  async buildResponseDto(admin: AdminEntity): Promise<AdminResponseDto> {
    const photo = admin.photoKey ? await this.storageService.getAccessUrl(admin.photoKey) : null;
    return AdminResponseDto.fromEntity(admin, photo?.url ?? null);
  }

  private async assertCurrentPassword(id: number, password: string | undefined): Promise<void> {
    if (!password) throw AppException.badRequest('admin.errors.current_password_required');

    const admin = await this.adminRepository.findWithPassword({ id });
    if (!(await this.passwordService.verify(password, admin?.passwordHash))) {
      throw AppException.forbidden('admin.errors.current_password_incorrect');
    }
  }

  private async assertUsernameFree(username: string, ownId: number): Promise<void> {
    if (await this.adminRepository.existsByUsername(username, ownId)) {
      throw AppException.conflict('admin.errors.username_taken');
    }
  }
}

function toUnixSeconds(date: Date | null): number | undefined {
  return date ? Math.floor(date.getTime() / 1000) : undefined;
}

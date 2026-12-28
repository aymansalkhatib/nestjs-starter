import { Injectable, OnModuleInit } from '@nestjs/common';

import { AuthPrincipal, AuthPrincipalResolver } from 'core/auth/auth-principal.interface';
import { AuthPrincipalService } from 'core/auth/auth-principal.service';
import { AppException } from 'core/exceptions/app.exception';
import { PaginatedResponse } from 'core/pagination/paginated-response.interface';
import { Role } from 'domain/enums/role.enum';
import { StorageService, UploadInput, Visibility } from 'infrastructure/storage';
import { CityService } from 'modules/cities/services/city.service';
import { SessionService } from 'modules/sessions/services/session.service';

import { CompleteUserProfileDto } from '../dto/complete-user-profile.dto';
import { CreateUserDto } from '../dto/create-user.dto';
import { ListUsersQueryDto } from '../dto/list-users-query.dto';
import { UpdateUserMeDto } from '../dto/update-user-me.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { UserEntity } from '../entities/user.entity';
import { UserRepository } from '../repositories/user.repository';

@Injectable()
export class UserService implements AuthPrincipalResolver, OnModuleInit {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly cityService: CityService,
    private readonly sessionService: SessionService,
    private readonly storageService: StorageService,
    private readonly principals: AuthPrincipalService,
  ) {}

  onModuleInit(): void {
    this.principals.register(Role.USER, this);
  }

  // ---------- Lookup ----------

  async findPrincipalById(id: number): Promise<AuthPrincipal | null> {
    const user = await this.userRepository.findById(id);
    if (!user) return null;
    const { isActive, isProfileCompleted } = user;
    return { id, role: Role.USER, isActive, isProfileCompleted };
  }

  findPage(query: ListUsersQueryDto): Promise<PaginatedResponse<UserEntity>> {
    return this.userRepository.findPage(query);
  }

  async findByIdOrFail(id: number): Promise<UserEntity> {
    const user = await this.userRepository.findById(id);
    if (!user) throw AppException.notFound('user.errors.not_found');
    return user;
  }

  /** A user signs up by signing in: the first verified code creates the account. */
  async findOrCreateByPhone(phone: string): Promise<UserEntity> {
    return (
      (await this.userRepository.findByPhone(phone)) ??
      (await this.userRepository.create({ phone }))
    );
  }

  // ---------- Own profile ----------

  async completeProfile(id: number, dto: CompleteUserProfileDto): Promise<UserEntity> {
    const { isProfileCompleted } = await this.findByIdOrFail(id);
    if (isProfileCompleted) throw AppException.conflict('user.errors.profile_already_completed');

    await this.cityService.assertExists(dto.cityId);
    return this.updateAccount(id, { ...dto, isProfileCompleted: true });
  }

  async updateProfile(id: number, dto: UpdateUserMeDto): Promise<UserEntity> {
    if (dto.cityId) await this.cityService.assertExists(dto.cityId);
    await this.userRepository.update(id, dto);
    return this.findByIdOrFail(id);
  }

  async updatePhoto(id: number, photo: UploadInput | undefined): Promise<UserEntity> {
    const { photoKey: previousKey } = await this.findByIdOrFail(id);
    const { key: photoKey } = await this.storageService.upload(photo, {
      visibility: Visibility.PUBLIC,
      folder: 'avatars/users',
    });

    await this.userRepository.update(id, { photoKey });
    await this.storageService.discard(previousKey);
    return this.findByIdOrFail(id);
  }

  // ---------- Administration ----------

  async create(dto: CreateUserDto): Promise<UserEntity> {
    if (await this.userRepository.existsByPhone(dto.phone)) {
      throw AppException.conflict('user.errors.phone_taken');
    }
    await this.cityService.assertExists(dto.cityId);
    return this.userRepository.create({ ...dto, isProfileCompleted: true });
  }

  activate(id: number): Promise<UserEntity> {
    return this.updateAccount(id, { isActive: true });
  }

  /** Signs the user out everywhere and refuses new sign-ins. */
  async deactivate(id: number): Promise<UserEntity> {
    const user = await this.updateAccount(id, { isActive: false });
    await this.sessionService.closeAll(Role.USER, id);
    return user;
  }

  // ---------- Response ----------

  async buildResponseDto(user: UserEntity): Promise<UserResponseDto> {
    const photo = user.photoKey ? await this.storageService.getAccessUrl(user.photoKey) : null;
    return UserResponseDto.fromEntity(user, photo?.url ?? null);
  }

  /** For changes to what AuthPrincipal holds: they must apply from the next request. */
  private async updateAccount(id: number, changes: Partial<UserEntity>): Promise<UserEntity> {
    await this.userRepository.update(id, changes);
    await this.principals.invalidate(Role.USER, id);
    return this.findByIdOrFail(id);
  }
}

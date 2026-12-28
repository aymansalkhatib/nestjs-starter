import { Role } from 'domain/enums/role.enum';

import { UserEntity } from '../entities/user.entity';
import { Gender } from '../enums/gender.enum';

export class UserResponseDto {
  role: Role.USER;
  id: number;
  phone: string;
  firstName: string | null;
  lastName: string | null;
  gender: Gender | null;
  birthDate: string | null;
  cityId: number | null;
  address: string | null;
  photoUrl: string | null;
  isProfileCompleted: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;

  /** Lists every field, so a new column stays private until it is added here. */
  static fromEntity(user: UserEntity, photoUrl: string | null): UserResponseDto {
    return {
      role: Role.USER,
      id: user.id,
      phone: user.phone,
      firstName: user.firstName,
      lastName: user.lastName,
      gender: user.gender,
      birthDate: user.birthDate,
      cityId: user.cityId,
      address: user.address,
      photoUrl,
      isProfileCompleted: user.isProfileCompleted,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

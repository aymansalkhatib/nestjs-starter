import { Role } from 'domain/enums/role.enum';

import { AdminEntity } from '../entities/admin.entity';

export class AdminResponseDto {
  role: Role.ADMIN;
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  photoUrl: string | null;
  createdAt: Date;
  updatedAt: Date;

  /** Lists every field, so a new column stays private until it is added here. */
  static fromEntity(admin: AdminEntity, photoUrl: string | null): AdminResponseDto {
    return {
      role: Role.ADMIN,
      id: admin.id,
      username: admin.username,
      firstName: admin.firstName,
      lastName: admin.lastName,
      phone: admin.phone,
      photoUrl,
      createdAt: admin.createdAt,
      updatedAt: admin.updatedAt,
    };
  }
}

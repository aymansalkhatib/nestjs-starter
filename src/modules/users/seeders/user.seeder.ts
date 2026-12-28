import { INestApplicationContext } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { UserEntity } from '../entities/user.entity';
import { Gender } from '../enums/gender.enum';

/** Sample accounts for development. */
const USERS: Partial<UserEntity>[] = [
  {
    phone: '+963936000001',
    firstName: 'Ali',
    lastName: 'Hassan',
    gender: Gender.MALE,
    birthDate: '1995-02-14',
    cityId: 1,
    address: 'Mazzeh',
    isProfileCompleted: true,
  },
  {
    phone: '+963936000002',
    firstName: 'Nour',
    lastName: 'Hamdan',
    gender: Gender.FEMALE,
    birthDate: '1998-07-09',
    cityId: 2,
    address: 'Kafr Souseh',
    isProfileCompleted: true,
  },
  {
    phone: '+963936000003',
    firstName: 'Mahmoud',
    lastName: 'Qassem',
    gender: Gender.MALE,
    birthDate: '1989-11-23',
    cityId: 3,
    address: 'New Aleppo',
    isProfileCompleted: true,
  },
  {
    phone: '+963936000004',
    firstName: 'Rama',
    lastName: 'Najjar',
    gender: Gender.FEMALE,
    birthDate: '2000-04-17',
    cityId: 4,
    address: 'Al Waer',
    isProfileCompleted: true,
  },
  {
    phone: '+963936000005',
    firstName: 'Samer',
    lastName: 'Khoury',
    gender: Gender.MALE,
    birthDate: '1992-01-30',
    cityId: 5,
    address: 'Al Ziraa',
    isProfileCompleted: true,
  },
];

export async function seedUsers(app: INestApplicationContext): Promise<void> {
  await app.get(DataSource).getRepository(UserEntity).upsert(USERS, ['phone']);
}

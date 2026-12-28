import { INestApplicationContext } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { CityEntity } from '../entities/city.entity';

/** The 14 governorates of Syria. Ids are fixed, because the areas below refer to them. */
const CITIES: CityEntity[] = [
  { id: 1, nameEn: 'Damascus', nameAr: 'دمشق' },
  { id: 2, nameEn: 'Rural Damascus', nameAr: 'ريف دمشق' },
  { id: 3, nameEn: 'Aleppo', nameAr: 'حلب' },
  { id: 4, nameEn: 'Homs', nameAr: 'حمص' },
  { id: 5, nameEn: 'Hama', nameAr: 'حماة' },
  { id: 6, nameEn: 'Latakia', nameAr: 'اللاذقية' },
  { id: 7, nameEn: 'Tartus', nameAr: 'طرطوس' },
  { id: 8, nameEn: 'Idlib', nameAr: 'إدلب' },
  { id: 9, nameEn: 'Daraa', nameAr: 'درعا' },
  { id: 10, nameEn: 'As-Suwayda', nameAr: 'السويداء' },
  { id: 11, nameEn: 'Quneitra', nameAr: 'القنيطرة' },
  { id: 12, nameEn: 'Ar-Raqqah', nameAr: 'الرقة' },
  { id: 13, nameEn: 'Deir ez-Zor', nameAr: 'دير الزور' },
  { id: 14, nameEn: 'Al-Hasakah', nameAr: 'الحسكة' },
];

export async function seedCities(app: INestApplicationContext): Promise<void> {
  const dataSource = app.get(DataSource);
  await dataSource
    .createQueryBuilder()
    .insert()
    // Names the columns, because TypeORM otherwise leaves a generated id out.
    .into(CityEntity, ['id', 'nameEn', 'nameAr'])
    .values(CITIES)
    .orUpdate(['name_en', 'name_ar'], ['id'])
    .execute();
  await dataSource.query(
    `SELECT setval(pg_get_serial_sequence('cities', 'id'), (SELECT MAX(id) FROM cities))`,
  );
}

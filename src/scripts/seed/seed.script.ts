// Before any import, so nothing captures the time zone of the host.
process.env.TZ = 'UTC';

import { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';

import { AppConfigService, Environment } from 'infrastructure/config';
import { seedAdmin } from 'modules/admins/seeders/admin.seeder';
import { seedAreas } from 'modules/areas/seeders/area.seeder';
import { seedCities } from 'modules/cities/seeders/city.seeder';
import { seedUsers } from 'modules/users/seeders/user.seeder';

import { AppModule } from '../../app.module';

interface Seeder {
  name: string;
  run: (app: INestApplicationContext) => Promise<void>;
}

/** Safe to repeat on a database in use. Parents come before the rows that refer to them. */
const SEEDERS: Seeder[] = [
  { name: 'cities', run: seedCities },
  { name: 'areas', run: seedAreas },
  { name: 'admin', run: seedAdmin },
];

/** Never run in production. */
const SAMPLE_SEEDERS: Seeder[] = [{ name: 'users', run: seedUsers }];

/**
 * Emptied first, outside production. Tokens and codes go with the accounts: ids start
 * over, and a leftover session would belong to someone else.
 */
const RESET_TABLES = ['sessions', 'otps', 'users', 'admins', 'areas'];

async function seed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const isProduction = app.get(AppConfigService).get('NODE_ENV') === Environment.PRODUCTION;

  if (!isProduction) {
    await app.get(DataSource).query(`TRUNCATE ${RESET_TABLES.join(', ')} RESTART IDENTITY`);
    console.log(`Emptied ${RESET_TABLES.join(', ')}`);
  }
  for (const { name, run } of isProduction ? SEEDERS : [...SEEDERS, ...SAMPLE_SEEDERS]) {
    await run(app);
    console.log(`Seeded ${name}`);
  }

  await app.close();
}

seed().catch((error: unknown) => {
  console.error('Seeding failed:', error);
  process.exit(1);
});

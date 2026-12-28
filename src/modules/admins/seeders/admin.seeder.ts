import { INestApplicationContext } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { PasswordService } from 'core/auth/password.service';
import { AppConfigService } from 'infrastructure/config';

import { AdminEntity } from '../entities/admin.entity';

/** Creates the first admin from SEED_ADMIN_*. Never touches an account that exists. */
export async function seedAdmin(app: INestApplicationContext): Promise<void> {
  const config = app.get(AppConfigService);
  const admins = app.get(DataSource).getRepository(AdminEntity);

  const username = config.get('SEED_ADMIN_USERNAME');
  if (await admins.existsBy({ username })) return;

  await admins.insert({
    username,
    passwordHash: await app.get(PasswordService).hash(config.get('SEED_ADMIN_PASSWORD')),
    firstName: config.get('SEED_ADMIN_FIRST_NAME'),
    lastName: config.get('SEED_ADMIN_LAST_NAME'),
  });
}

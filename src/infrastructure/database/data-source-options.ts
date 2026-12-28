import { join } from 'node:path';
import { DataSourceOptions } from 'typeorm';

import { AppConfigService } from '../config';
import { DatabaseLogger } from './database.logger';
import { SnakeNamingStrategy } from './snake-naming.strategy';

const SOURCE_ROOT = join(__dirname, '..', '..');

/**
 * One set of options for the running app and the TypeORM CLI, so a migration is
 * generated, checked and applied under the same rules.
 *
 * `synchronize` stays off everywhere, development included: it would keep the
 * database identical to the entities and leave `migration:generate` with nothing
 * to compare.
 */
export function buildDataSourceOptions(config: AppConfigService): DataSourceOptions {
  return {
    type: 'postgres',
    host: config.get('DB_HOST'),
    port: config.get('DB_PORT'),
    username: config.get('DB_USER'),
    password: config.get('DB_PASSWORD'),
    database: config.get('DB_NAME'),
    schema: config.get('DB_SCHEMA'),
    ssl: buildSslOptions(config),
    namingStrategy: new SnakeNamingStrategy(),
    entities: [join(SOURCE_ROOT, 'modules', '*', 'entities', '*.entity.{ts,js}')],
    migrations: [join(SOURCE_ROOT, 'database', 'migrations', '*.{ts,js}')],
    migrationsTableName: 'migrations',
    synchronize: false,
    // Postgres generates UUIDs without an extension. TypeORM would ask for `uuid-ossp`, which a
    // managed database may refuse; extensions belong in migrations.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
    logger: new DatabaseLogger(),
    maxQueryExecutionTime: 1_000,
    extra: {
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      // The project schema comes first, so migrations never spell its name out and run
      // unchanged in every environment. The others hold extensions: `public` by default,
      // `extensions` on Supabase.
      options: `--search_path=${config.get('DB_SCHEMA')},public,extensions --timezone=UTC`,
    },
  };
}

export function buildSslOptions(config: AppConfigService) {
  if (!config.get('DB_SSL')) return false;
  return {
    rejectUnauthorized: config.get('DB_SSL_REJECT_UNAUTHORIZED'),
    ca: config.get('DB_SSL_CA'),
  };
}

import { Client } from 'pg';

import { AppConfigService, Environment } from '../config';
import { buildSslOptions } from './data-source-options';
import { getSqlState, SqlState } from './postgres-error.util';

const MAINTENANCE_DATABASE = 'postgres';

/**
 * Creates the configured schema when it is missing, and the database too outside
 * production: there, a missing database means a wrong DB_NAME and must fail.
 *
 * Runs before TypeORM connects, because its migrations table lives in that schema.
 */
export async function provisionDatabase(config: AppConfigService): Promise<void> {
  const isProduction = config.get('NODE_ENV') === Environment.PRODUCTION;
  if (!isProduction && !(await databaseExists(config))) {
    await withClient(config, MAINTENANCE_DATABASE, (client) =>
      client.query(`CREATE DATABASE ${client.escapeIdentifier(config.get('DB_NAME'))}`),
    );
  }

  await withClient(config, config.get('DB_NAME'), async (client) => {
    // Checked first: a managed role may lack CREATE on a database whose schema already exists.
    const { rowCount } = await client.query('SELECT 1 FROM pg_namespace WHERE nspname = $1', [
      config.get('DB_SCHEMA'),
    ]);
    if (!rowCount) {
      await client.query(`CREATE SCHEMA ${client.escapeIdentifier(config.get('DB_SCHEMA'))}`);
    }
  });
}

async function databaseExists(config: AppConfigService): Promise<boolean> {
  try {
    await withClient(config, config.get('DB_NAME'), () => Promise.resolve());
    return true;
  } catch (error) {
    if (getSqlState(error) === SqlState.INVALID_CATALOG_NAME) return false;
    throw error;
  }
}

async function withClient<T>(
  config: AppConfigService,
  database: string,
  run: (client: Client) => Promise<T>,
): Promise<T> {
  const client = new Client({
    host: config.get('DB_HOST'),
    port: config.get('DB_PORT'),
    user: config.get('DB_USER'),
    password: config.get('DB_PASSWORD'),
    database,
    ssl: buildSslOptions(config),
  });

  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

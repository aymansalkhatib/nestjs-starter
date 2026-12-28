import { Client } from 'pg';

// Relative, because Jest resolves no path alias in a global setup.
import { loadEnvironment } from '../../src/infrastructure/config/load-environment';

/** Drops the test schema, so every run starts from the migrations alone. */
export default async function resetDatabase(): Promise<void> {
  const env = loadEnvironment();
  if (!env.DB_SCHEMA.endsWith('_test')) {
    throw new Error(`Refusing to drop "${env.DB_SCHEMA}": a test schema ends with _test`);
  }

  const client = new Client({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
  });
  await client.connect();
  await client.query(`DROP SCHEMA IF EXISTS ${env.DB_SCHEMA} CASCADE`);
  await client.end();
}

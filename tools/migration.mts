/**
 * `generate <Name>` writes the migration that takes the database from the existing
 * migrations to the entities. `check` fails when such a difference exists (CI).
 *
 * TypeORM spells the schema out in part of the SQL it generates, which ties a migration
 * to the database it was generated on. The connection already sets `search_path`, so the
 * name is removed here and the migration runs under any schema.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import * as prettier from 'prettier';

const MIGRATIONS = 'src/database/migrations';
const DATA_SOURCE = 'dist/infrastructure/database/data-source.js';

function typeorm(...args: string[]): void {
  execFileSync(process.execPath, ['node_modules/typeorm/cli.js', '-d', DATA_SOURCE, ...args], {
    stdio: 'inherit',
  });
}

function readSchemaName(): string {
  const require = createRequire(import.meta.url);
  const config = require('../dist/infrastructure/config/load-environment.js') as {
    loadEnvironment(): { DB_SCHEMA: string };
  };
  return config.loadEnvironment().DB_SCHEMA;
}

async function generate(name: string): Promise<void> {
  typeorm('migration:generate', join(MIGRATIONS, name));

  const file = readdirSync(MIGRATIONS).find((entry) => entry.endsWith(`-${name}.ts`));
  if (!file) throw new Error(`TypeORM wrote no migration named ${name}`);

  const path = join(MIGRATIONS, file);
  const portable = readFileSync(path, 'utf8').replaceAll(`"${readSchemaName()}".`, '');
  const options = await prettier.resolveConfig(path);
  writeFileSync(path, await prettier.format(portable, { ...options, filepath: path }));
  console.log(`Review the SQL, then restart the app or run \`npm run migration:run\`: ${path}`);
}

async function main([command, name = '']: string[]): Promise<void> {
  if (command === 'generate' && !/^[A-Z][A-Za-z0-9]+$/.test(name)) {
    throw new Error('Name the migration in PascalCase: npm run migration:generate -- AddOrders');
  }

  // The comparison is with the database, so it has to be up to date first.
  typeorm('migration:run');
  if (command === 'generate') await generate(name);
  else typeorm('migration:generate', join(MIGRATIONS, 'Pending'), '--check');
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  // TypeORM has already printed why it failed.
  if (error instanceof Error && !('status' in error)) console.error(error.message);
  process.exit(1);
}

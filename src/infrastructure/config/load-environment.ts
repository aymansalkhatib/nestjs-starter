import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { EnvironmentConfig, environmentSchema } from './env.schema';
import { Environment } from './environment.enum';

/**
 * Loads the env files of the current NODE_ENV and validates the result. The app
 * and the TypeORM CLI both start here, so they always agree on the configuration.
 *
 * A variable already set in the process wins over the files. `.local` files are
 * git-ignored: they override the committed defaults on one machine.
 */
export function loadEnvironment(): EnvironmentConfig {
  // Never guessed: a server that forgot it would run on the public secrets of development.
  const name = process.env.NODE_ENV;
  if (!name) throw new Error(`Set NODE_ENV to ${Object.values(Environment).join(', ')}`);

  [`env/.env.${name}.local`, `env/.env.${name}`]
    .filter((file) => existsSync(file))
    .forEach((file) => loadEnvFile(file));

  return parseEnvironment(process.env);
}

/** Validates the variables, or throws one error that lists every invalid one. */
export function parseEnvironment(env: NodeJS.ProcessEnv): EnvironmentConfig {
  // An empty value (`REDIS_URL=`) means "not set", so an env file can list every
  // optional variable.
  const defined = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ''));
  const result = environmentSchema.safeParse(defined);
  if (result.success) return result.data;

  const issues = result.error.issues.map(
    (issue) => `  - ${issue.path.join('.')}: ${issue.message}`,
  );
  throw new Error(`Invalid environment variables:\n${issues.join('\n')}`);
}

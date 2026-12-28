import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

import { Environment } from './environment.enum';
import { loadEnvironment, parseEnvironment } from './load-environment';

const readEnvFile = (name: string): NodeJS.ProcessEnv =>
  parseEnv(readFileSync(`env/${name}`, 'utf8'));

/** The production template with every placeholder replaced, as a deployer would. */
const productionEnv = (overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv => ({
  ...readEnvFile('.env.production.example'),
  APP_URL: 'https://api.example.com',
  CORS_ORIGINS: 'https://app.example.com',
  DB_HOST: 'db.example.com',
  DB_USER: 'app',
  DB_PASSWORD: 'a-real-password',
  DB_NAME: 'app',
  JWT_ACCESS_SECRET: 'x'.repeat(48),
  JWT_ISSUER: 'example-api',
  JWT_AUDIENCE: 'example-clients',
  SEED_ADMIN_PASSWORD: 'a-real-admin-password',
  STORAGE_SUPABASE_URL: 'https://example.supabase.co',
  STORAGE_SUPABASE_SECRET_KEY: 'a-real-service-key',
  ...overrides,
});

describe('loadEnvironment', () => {
  it('refuses to guess which environment it runs in', () => {
    const env = jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: undefined });

    expect(() => loadEnvironment()).toThrow('Set NODE_ENV to development, test, production');
    env.restore();
  });
});

describe('parseEnvironment', () => {
  it.each(['.env.development', '.env.test'])('accepts the committed %s', (file) => {
    expect(() => parseEnvironment(readEnvFile(file))).not.toThrow();
  });

  it('converts values to their real types', () => {
    const env = parseEnvironment(readEnvFile('.env.development'));

    expect(env.NODE_ENV).toBe(Environment.DEVELOPMENT);
    expect(env.DB_PORT).toBe(5432);
    expect(env.DB_SSL).toBe(false);
    expect(env.CORS_ORIGINS).toEqual(['*']);
  });

  it('treats an empty value as not set', () => {
    const env = parseEnvironment({ ...readEnvFile('.env.development'), REDIS_URL: '' });

    expect(env.REDIS_URL).toBeUndefined();
  });

  it('lists every invalid variable in one error', () => {
    const env = { ...readEnvFile('.env.development'), DB_PORT: 'abc', JWT_ACCESS_SECRET: 'short' };

    expect(() => parseEnvironment(env)).toThrow(/DB_PORT[\s\S]*JWT_ACCESS_SECRET/);
  });

  it.each([
    ['REDIS_URL', { CACHE_DRIVER: 'redis', REDIS_URL: '' }],
    ['STORAGE_LOCAL_PATH', { STORAGE_DRIVER: 'local', STORAGE_LOCAL_PATH: '' }],
    ['STORAGE_SUPABASE_URL', { STORAGE_DRIVER: 'supabase' }],
    ['CORS_ORIGINS', { CORS_ORIGINS: 'https://app.example.com/' }],
    ['CORS_ORIGINS', { CORS_ORIGINS: 'app.example.com' }],
    ['DB_SCHEMA', { DB_SCHEMA: 'My Schema' }],
    ['PHONE_DEFAULT_REGION', { PHONE_DEFAULT_REGION: 'Syria' }],
    ['NOTIFICATIONS_FIREBASE_SERVICE_ACCOUNT', { NOTIFICATIONS_FIREBASE_SERVICE_ACCOUNT: '{bad' }],
  ])('requires a valid %s', (variable, overrides) => {
    const env = { ...readEnvFile('.env.development'), ...overrides };

    expect(() => parseEnvironment(env)).toThrow(variable);
  });

  describe('in production', () => {
    it('accepts the template once its placeholders are replaced', () => {
      expect(parseEnvironment(productionEnv()).DB_SSL).toBe(true);
    });

    it.each([
      ['a placeholder secret', { JWT_ACCESS_SECRET: `CHANGE_ME_${'x'.repeat(40)}` }],
      [
        'the development secret',
        { JWT_ACCESS_SECRET: readEnvFile('.env.development').JWT_ACCESS_SECRET },
      ],
      ['any origin', { CORS_ORIGINS: '*' }],
      ['a fixed OTP code', { OTP_FIXED_CODE: '000000' }],
    ])('rejects %s', (_, overrides) => {
      expect(() => parseEnvironment(productionEnv(overrides))).toThrow('Invalid environment');
    });
  });
});

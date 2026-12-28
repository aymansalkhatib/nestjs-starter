import { INestApplication } from '@nestjs/common';

import { RedisConnection } from 'infrastructure/redis';

import { api, expectData, expectError, signInAdmin, signInUser } from './support/api';
import { createTestApp } from './support/test-app';

const env = { CACHE_DRIVER: 'redis' };

/** An app that starts with an empty Redis. */
async function createRedisApp(variables: Record<string, string> = {}): Promise<INestApplication> {
  const app = await createTestApp({ env: { ...env, ...variables } });
  const { client } = app.get(RedisConnection);
  if (client!.status !== 'ready') await new Promise((ready) => client!.once('ready', ready));
  await client!.flushdb();
  return app;
}

describe('With Redis', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createRedisApp();
  });

  afterAll(() => app.close());

  it('serves every request the same from the cache as from the database', async () => {
    const admin = api(app, await signInAdmin(app));

    const [first, second] = [await admin.get('/admin/me'), await admin.get('/admin/me')];

    expect(expectData(second)).toEqual(expectData(first));
    expect(await app.get(RedisConnection).client!.keys('*auth:principal:admin:*')).toHaveLength(1);
  });

  it('applies a deactivation to the very next request', async () => {
    const admin = api(app, await signInAdmin(app));
    const { user, accessToken } = await signInUser(app, '+963936500001');
    expectData(await api(app, accessToken).get('/user/me'));

    expectData(await admin.patch(`/admin/users/${user.id}/deactivate`));

    expectError(await api(app, accessToken).get('/user/me'), 401, 'AUTH_ACCOUNT_DISABLED');
  });
});

describe('Rate limit in Redis', () => {
  const apps: INestApplication[] = [];

  beforeAll(async () => {
    apps.push(await createRedisApp({ AUTH_THROTTLE_LIMIT: '3' }));
    apps.push(await createRedisApp({ AUTH_THROTTLE_LIMIT: '3' }));
  });

  afterAll(() => Promise.all(apps.map((app) => app.close())));

  it('shares one budget between two instances of the app', async () => {
    const statuses: number[] = [];
    for (const app of [...apps, ...apps, ...apps]) {
      const login = api(app).post('/auth/admin/login').send({ username: 'x', password: 'y' });
      statuses.push((await login).statusCode);
    }

    expect(statuses).toEqual([401, 401, 401, 429, 429, 429]);
  });
});

describe('When Redis is down', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({
      env: { ...env, REDIS_URL: 'redis://127.0.0.1:1', AUTH_THROTTLE_LIMIT: '3' },
    });
  });

  afterAll(() => app.close());

  it('keeps answering at full speed, and still limits sign-in attempts', async () => {
    const startedAt = Date.now();

    const admin = api(app, await signInAdmin(app));
    for (let i = 0; i < 5; i++) expectData(await admin.get('/admin/me'));

    expect(Date.now() - startedAt).toBeLessThan(2_000);

    const attempt = () => api(app).post('/auth/admin/login').send({ username: 'x', password: 'y' });
    await attempt();
    await attempt();
    expectError(await attempt(), 429, 'TOO_MANY_REQUESTS');
  });
});

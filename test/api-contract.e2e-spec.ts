import { INestApplication } from '@nestjs/common';
import request, { Response } from 'supertest';

import { UserService } from 'modules/users/services/user.service';

import { api, expectData, expectError, signInAdmin, signInUser } from './support/api';
import { createTestApp } from './support/test-app';

/**
 * What every endpoint shares: see .claude/rules/api.md. It uses accounts only, so it stays
 * valid whatever feature modules a project has.
 */
describe('API contract', () => {
  const USER = {
    phone: '+963936100002',
    firstName: 'Rana',
    lastName: 'Khoury',
    gender: 'female',
    birthDate: '1990-05-10',
    cityId: 1,
  };
  let app: INestApplication;
  let admin: ReturnType<typeof api>;
  let user: ReturnType<typeof api>;

  beforeAll(async () => {
    app = await createTestApp();
    admin = api(app, await signInAdmin(app));
    user = api(app, (await signInUser(app, '+963936100001')).accessToken);
    expectData(await admin.post('/admin/users').send(USER), 201);
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(() => app.close());

  const login = () => api(app).post('/auth/admin/login');
  const outsideApi = () => request(app.getHttpServer());

  describe('errors', () => {
    const cases: [string, number, string, () => PromiseLike<Response>][] = [
      ['malformed JSON', 400, 'INVALID_REQUEST', () => login().type('json').send('{bad')],
      [
        'a body nested without end',
        400,
        'INVALID_REQUEST',
        () => login().send({ username: JSON.parse('['.repeat(5000) + ']'.repeat(5000)) }),
      ],
      ['a missing field', 400, 'VALIDATION_FAILED', () => login()],
      ['a bad id', 400, 'VALIDATION_FAILED', () => admin.get('/admin/users/12abc')],
      ['a bad query', 400, 'VALIDATION_FAILED', () => admin.get('/admin/users?limit=1000')],
      ['a page too far', 400, 'VALIDATION_FAILED', () => admin.get(`/admin/users?page=${1e20}`)],
      ['an unknown field', 400, 'VALIDATION_FAILED', () => admin.get('/admin/users?colour=red')],
      ['a NUL character', 400, 'INVALID_DATA', () => admin.get('/admin/users?search=%00')],
      ['no token', 401, 'AUTH_MISSING_TOKEN', () => api(app).get('/admin/me')],
      ['a bad token', 401, 'AUTH_INVALID_TOKEN', () => api(app, 'nope').get('/admin/me')],
      [
        'wrong credentials',
        401,
        'ADMIN_INVALID_CREDENTIALS',
        () => login().send({ username: 'admin', password: 'wrong' }),
      ],
      ['another role', 403, 'AUTH_FORBIDDEN_ROLE', () => user.get('/admin/users')],
      ['an unknown address', 404, 'ROUTE_NOT_FOUND', () => api(app).get('/nope')],
      [
        'an unknown address outside the API',
        404,
        'ROUTE_NOT_FOUND',
        () => outsideApi().get('/wp-login.php'),
      ],
      [
        'a bad body outside the API',
        400,
        'INVALID_REQUEST',
        () => outsideApi().post('/').type('json').send('{bad'),
      ],
      ['an unknown record', 404, 'USER_NOT_FOUND', () => admin.get('/admin/users/999999')],
      ['a conflict', 409, 'USER_PHONE_TAKEN', () => admin.post('/admin/users').send(USER)],
      [
        'a body over the limit',
        413,
        'PAYLOAD_TOO_LARGE',
        () => login().send({ username: 'x'.repeat(2_000_000) }),
      ],
      ['a missing file', 422, 'STORAGE_FILE_REQUIRED', () => admin.post('/admin/me/photo')],
    ];

    it.each(cases)('answers %s with %i %s', async (_, statusCode, code, send) => {
      expectError(await send(), statusCode, code);
    });

    it.each(cases)('answers %s in Arabic too', async (_, statusCode, code, send) => {
      const pending = send() as unknown as { set(name: string, value: string): Promise<Response> };
      const { message } = expectError(await pending.set('x-lang', 'ar'), statusCode, code);

      expect(message).toMatch(/[\u0600-\u06FF]/);
    });

    it('names every invalid field, and says "required" when one is missing', async () => {
      const response = await login().send({ password: 5 });

      const { message, errors } = expectError(response, 400, 'VALIDATION_FAILED');
      expect(errors).toEqual([
        { field: 'username', message: 'Username is required.' },
        { field: 'password', message: 'Password must be text.' },
      ]);
      expect(message).toBe('Username is required.');
    });

    it('rejects a field it does not know', async () => {
      const response = await login().send({ username: 'admin', password: 'x', isAdmin: true });

      const { errors } = expectError(response, 400, 'VALIDATION_FAILED');
      expect(errors).toEqual([{ field: 'isAdmin', message: 'isAdmin is not a known field.' }]);
    });

    it('hides the cause of an unexpected failure', async () => {
      jest
        .spyOn(app.get(UserService), 'findPage')
        .mockRejectedValueOnce(new Error('password of the database: hunter2'));

      const response = await admin.get('/admin/users');

      expectError(response, 500, 'INTERNAL_ERROR');
      expect(response.text).not.toContain('hunter2');
    });
  });

  describe('successes', () => {
    it('wraps an object', async () => {
      expect(expectData(await admin.get('/admin/me'))).toMatchObject({ username: 'admin' });
    });

    it('wraps a page and describes it', async () => {
      const page = await admin.get('/admin/users?page=1&limit=5&search=nobody');

      expect(expectData(page)).toEqual([]);
      expect(page.body.pagination).toEqual({
        total: 0,
        page: 1,
        limit: 5,
        totalPages: 0,
        nextPage: null,
        prevPage: null,
        hasNextPage: false,
        hasPrevPage: false,
      });
    });

    it('puts the text of an action in data.message', async () => {
      const response = await api(app).post('/auth/logout').send({ refreshToken: 'unknown' });

      expect(expectData(response)).toEqual({ message: 'Logged out successfully.' });
    });
  });

  describe('with X-Case-Format: snake', () => {
    it('reads and writes snake_case', async () => {
      const response = await admin
        .patch('/admin/me')
        .set('X-Case-Format', 'snake')
        .send({ first_name: 'Samer' });

      const data = expectData(response);
      expect(data).toMatchObject({ first_name: 'Samer' });
      expect(data).not.toHaveProperty('firstName');
    });

    it('covers the query string, the pagination and the errors', async () => {
      const page = await admin.get('/admin/users?is_active=true').set('X-Case-Format', 'snake');
      expect(page.body.pagination).toHaveProperty('total_pages');

      const failure = await api(app).post('/auth/refresh').set('X-Case-Format', 'snake');
      expect(failure.body).toMatchObject({
        status_code: 400,
        error: 'VALIDATION_FAILED',
        errors: [{ field: 'refresh_token', message: expect.any(String) }],
      });
    });
  });

  describe('language', () => {
    const messageFor = async (headers: Record<string, string>) => {
      const response = await api(app).get('/nope').set(headers);
      return expectError(response, 404, 'ROUTE_NOT_FOUND').message;
    };
    const ENGLISH = 'This address does not exist.';
    const ARABIC = 'هذا العنوان غير موجود.';

    it('prefers an explicit choice over the Accept-Language of the browser', async () => {
      const browser = { 'accept-language': 'en-US,en;q=0.9' };

      expect(await messageFor(browser)).toBe(ENGLISH);
      expect(await messageFor({ ...browser, 'x-lang': 'ar' })).toBe(ARABIC);
      expect(await messageFor({ 'accept-language': 'ar-SY,ar;q=0.9' })).toBe(ARABIC);
    });

    it.each(['fr', 'toString', '__proto__', '../ar', ''])(
      'answers in English when asked for %p',
      async (language) => {
        expect(await messageFor({ 'x-lang': language })).toBe(ENGLISH);
      },
    );
  });

  it('sends back the request id, and replaces one that is not a UUID', async () => {
    const id = 'c0a8012e-7b1f-4c55-9f0e-0a1b2c3d4e5f';

    const kept = await admin.get('/admin/me').set('x-request-id', id);
    const replaced = await admin.get('/admin/me').set('x-request-id', 'forged\tline');

    expect(kept.headers['x-request-id']).toBe(id);
    expect(replaced.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('sends headers that let a browser run and store nothing it opens here', async () => {
    const { headers } = await admin.get('/admin/me');

    expect(headers).toMatchObject({
      'cache-control': 'no-store',
      'content-security-policy': expect.stringContaining("default-src 'none'"),
      'strict-transport-security': expect.any(String),
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
    });
    expect(headers).not.toHaveProperty('x-powered-by');
  });

  it('compresses large answers, except where one could hold a token', async () => {
    // Refused with one error per field, which makes the answer large enough.
    const unknownFields = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`f${i}`, 1]));
    const encodingOf = async (path: string) => {
      const response = await admin.post(path).set('accept-encoding', 'gzip').send(unknownFields);
      expect(response.statusCode).toBe(400);
      return response.headers['content-encoding'];
    };

    expect(await encodingOf('/admin/users')).toBe('gzip');
    expect(await encodingOf('/auth/admin/login')).toBeUndefined();
  });

  it('answers the probes and the landing page outside /api', async () => {
    expect(expectData(await outsideApi().get('/healthz'))).toMatchObject({ status: 'ok' });
    expect(expectData(await outsideApi().get('/healthz/ready'))).toMatchObject({
      info: { database: { status: 'up' } },
    });
    expect(expectData(await outsideApi().get('/api/info'))).toMatchObject({ status: 'ok' });
    expect((await outsideApi().get('/')).text).toContain('<!doctype html>');
  });
});

describe('Limits set in the environment', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({
      env: { AUTH_THROTTLE_LIMIT: '1', CORS_ORIGINS: 'https://app.example.com' },
    });
  });

  afterAll(() => app.close());

  it('lets only the web apps of CORS_ORIGINS read the answers', async () => {
    const allowedOrigin = async (origin: string) => {
      const { headers } = await api(app).get('/nope').set('origin', origin);
      return headers['access-control-allow-origin'];
    };

    expect(await allowedOrigin('https://app.example.com')).toBe('https://app.example.com');
    expect(await allowedOrigin('https://evil.example.com')).toBeUndefined();
  });

  it.each([
    ['POST /auth/admin/login', () => api(app).post('/auth/admin/login')],
    ['POST /auth/user/otp/request', () => api(app).post('/auth/user/otp/request')],
    ['POST /auth/user/otp/verify', () => api(app).post('/auth/user/otp/verify')],
    ['PATCH /admin/me', () => api(app).patch('/admin/me')],
  ])('limits the guesses on %s', async (_, send) => {
    expect((await send()).statusCode).toBeLessThan(429);

    const refused = await send();

    expectError(refused, 429, 'TOO_MANY_REQUESTS');
    expect(Number(refused.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('leaves the other routes to the ordinary limit', async () => {
    const logout = () => api(app).post('/auth/logout').send({ refreshToken: 'unknown' });

    for (let i = 0; i < 3; i++) expectData(await logout());
  });
});

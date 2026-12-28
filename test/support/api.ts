import { INestApplication } from '@nestjs/common';
import request, { Response, Test } from 'supertest';

export const ADMIN = { username: 'admin', password: 'Admin@12345' };
/** Every code in the test environment: see OTP_FIXED_CODE. */
export const OTP_CODE = '000000';

type Method = 'get' | 'post' | 'patch' | 'delete';

/** `api(app, token).get('/cities')` calls `/api/v1/cities`. */
export function api(app: INestApplication, token?: string) {
  const send =
    (method: Method) =>
    (path: string): Test => {
      const test = request(app.getHttpServer())[method](`/api/v1${path}`);
      return token ? test.set('Authorization', `Bearer ${token}`) : test;
    };
  return { get: send('get'), post: send('post'), patch: send('patch'), delete: send('delete') };
}

/**
 * Asserts the one shape of a successful response and returns its `data`. Every test
 * reads responses through this function or `expectError`, so no endpoint can drift.
 */
export function expectData(response: Response, statusCode = 200) {
  expect(response).toMatchObject({ statusCode });
  const keys = Object.keys(response.body);
  expect(keys).toEqual(keys.includes('pagination') ? ['data', 'pagination'] : ['data']);
  return response.body.data;
}

/** Asserts the one shape of an error response and returns it. */
export function expectError(response: Response, statusCode: number, error: string) {
  expect(response.body).toEqual({
    statusCode,
    error,
    message: expect.stringMatching(/^[^{}]+$/),
    errors: expect.any(Array),
  });
  expect(response.statusCode).toBe(statusCode);
  expect(error).toMatch(/^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/);
  // A key instead of a text means that the translation is missing.
  expect(response.body.message).not.toMatch(/^\w+(\.\w+)+$/);
  return response.body as {
    message: string;
    errors: { field: string; message: string }[];
  };
}

export async function signInAdmin(app: INestApplication): Promise<string> {
  const session = expectData(await api(app).post('/auth/admin/login').send(ADMIN));
  return session.accessToken;
}

/** Signs a phone in, creating its account the first time. */
export async function signInUser(app: INestApplication, phone: string) {
  expectData(await api(app).post('/auth/user/otp/request').send({ phone }));
  const response = await api(app).post('/auth/user/otp/verify').send({ phone, code: OTP_CODE });
  return expectData(response) as {
    accessToken: string;
    refreshToken: string;
    user: { id: number; phone: string };
    requiresProfileCompletion: boolean;
  };
}

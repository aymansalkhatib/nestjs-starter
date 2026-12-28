import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { Role } from 'domain/enums/role.enum';
import { AppJwtService } from 'infrastructure/jwt';
import { SessionRepository } from 'modules/sessions/repositories/session.repository';

import { ADMIN, api, expectData, expectError, signInAdmin } from './support/api';
import { meetAt } from './support/race';
import { createTestApp } from './support/test-app';

describe('Admin sessions', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(() => jest.restoreAllMocks());

  afterAll(() => app.close());

  const login = (credentials = ADMIN) => api(app).post('/auth/admin/login').send(credentials);
  const refresh = (refreshToken: string) => api(app).post('/auth/refresh').send({ refreshToken });

  it('signs in and never returns the password hash', async () => {
    const response = await login();

    expect(expectData(response)).toEqual({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      user: expect.objectContaining({ role: 'admin', username: ADMIN.username }),
    });
    expect(response.text).not.toMatch(/passwordHash|\$2[aby]\$/);
  });

  it('exchanges a refresh token, and gives the same answer when the client asks again', async () => {
    const { refreshToken: first } = expectData(await login());
    const { refreshToken: second, accessToken, role } = expectData(await refresh(first));

    expect(role).toBe('admin');
    expectData(await api(app, accessToken).get('/admin/me'));
    expect(expectData(await refresh(first))).toMatchObject({ refreshToken: second });

    // Using the new token proves that it arrived: the first one is over.
    expectData(await refresh(second));
    expectError(await refresh(first), 401, 'AUTH_INVALID_TOKEN');
  });

  it('closes the session of a copied token, and only that one, however often it is sent', async () => {
    const { refreshToken: copied } = expectData(await login());
    const { refreshToken: latest } = expectData(await refresh(copied));
    await app.get(DataSource).query(`UPDATE sessions SET refreshed_at = now() - interval '1 hour'`);
    const { refreshToken: other } = expectData(await login());

    expectError(await refresh(copied), 401, 'AUTH_INVALID_TOKEN');
    expectError(await refresh(latest), 401, 'AUTH_INVALID_TOKEN');

    expectError(await refresh(copied), 401, 'AUTH_INVALID_TOKEN');
    expectData(await refresh(other));
  });

  it('gives parallel refreshes the same token, and keeps the session', async () => {
    const { refreshToken } = expectData(await login());
    meetAt(app.get(SessionRepository), 'findById', 5);

    const responses = await Promise.all(Array.from({ length: 5 }, () => refresh(refreshToken)));

    const tokens = responses.map((response) => expectData(response).refreshToken as string);
    expect(new Set(tokens).size).toBe(1);
    expectData(await refresh(tokens[0]));
  });

  it('closes one session on logout and keeps the others', async () => {
    const { refreshToken: phone } = expectData(await login());
    const { refreshToken: laptop } = expectData(await login());

    expectData(await api(app).post('/auth/logout').send({ refreshToken: phone }));

    expectError(await refresh(phone), 401, 'AUTH_INVALID_TOKEN');
    expectData(await refresh(laptop));
  });

  describe('changing credentials', () => {
    const changeMe = async (body: object, credentials = ADMIN) => {
      const { accessToken } = expectData(await login(credentials));
      return api(app, accessToken).patch('/admin/me').send(body);
    };

    it('needs the current password', async () => {
      const password = 'New@Password1';

      expectError(await changeMe({ password }), 400, 'ADMIN_CURRENT_PASSWORD_REQUIRED');
      expectError(
        await changeMe({ password, currentPassword: 'wrong' }),
        403,
        'ADMIN_CURRENT_PASSWORD_INCORRECT',
      );
    });

    it('keeps the spaces of a password', async () => {
      const spaced = { ...ADMIN, password: '  Spaced@123  ' };

      expectData(await changeMe({ password: spaced.password, currentPassword: ADMIN.password }));
      expectError(
        await login({ ...ADMIN, password: 'Spaced@123' }),
        401,
        'ADMIN_INVALID_CREDENTIALS',
      );

      expectData(
        await changeMe({ password: ADMIN.password, currentPassword: spaced.password }, spaced),
      );
    });

    it('signs every session out, even one being refreshed at that moment', async () => {
      const { user, ...session } = expectData(await login());
      const aMinuteAgo = { userId: user.id, role: Role.ADMIN, iat: Date.now() / 1000 - 60 };
      const accessToken = app.get(AppJwtService).createAccessToken(aMinuteAgo);
      let { refreshToken } = session as { refreshToken: string };
      let isChanging = true;
      const keepRefreshing = async () => {
        while (isChanging) {
          const response = await refresh(refreshToken);
          if (response.statusCode !== 200) return;
          ({ refreshToken } = expectData(response));
        }
      };

      const change = changeMe({ password: ADMIN.password, currentPassword: ADMIN.password });
      await Promise.all([keepRefreshing(), change.finally(() => (isChanging = false))]);

      expectData(await change);
      expectError(await refresh(refreshToken), 401, 'AUTH_INVALID_TOKEN');
      expectError(await api(app, accessToken).get('/admin/me'), 401, 'AUTH_INVALID_TOKEN');
    });

    it('rejects a password bcrypt would cut', async () => {
      const response = await changeMe({
        password: 'x'.repeat(73),
        currentPassword: ADMIN.password,
      });

      const { errors } = expectError(response, 400, 'VALIDATION_FAILED');
      expect(errors).toEqual([{ field: 'password', message: expect.stringContaining('72') }]);
    });

    it('updates the profile alone without a password', async () => {
      const data = expectData(await changeMe({ firstName: ' سامر ', phone: '0936 000 009' }));

      expect(data).toMatchObject({ firstName: 'سامر', phone: '+963936000009' });
      expect(expectData(await changeMe({ phone: null }))).toMatchObject({ phone: null });
    });
  });

  it('accepts the scheme of the token in any case', async () => {
    const token = await signInAdmin(app);

    expectData(await api(app).get('/admin/me').set('Authorization', `bearer ${token}`));
  });
});

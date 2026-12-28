import jwt from 'jsonwebtoken';

import { Role } from 'domain/enums/role.enum';
import { createConfigMock } from 'test-utils/test-helpers';

import { AppJwtService } from './app-jwt.service';

const SECRET = 'a'.repeat(48);
const ISSUER = 'api';
const AUDIENCE = 'clients';

describe('AppJwtService', () => {
  const service = new AppJwtService(
    createConfigMock({
      JWT_ACCESS_SECRET: SECRET,
      JWT_ACCESS_EXPIRES_IN_SECONDS: 900,
      JWT_ISSUER: ISSUER,
      JWT_AUDIENCE: AUDIENCE,
    }),
  );

  const sign = (payload: object, secret = SECRET, options: jwt.SignOptions = {}): string =>
    jwt.sign(payload, secret, {
      algorithm: 'HS256',
      expiresIn: 900,
      issuer: ISSUER,
      audience: AUDIENCE,
      ...options,
    });

  it('reads back the payload it signed', () => {
    const token = service.createAccessToken({ userId: 7, role: Role.ADMIN });

    expect(service.verifyAccessToken(token)).toEqual({
      userId: 7,
      role: Role.ADMIN,
      iat: expect.any(Number),
    });
  });

  it('sets the configured lifetime', () => {
    const { iat, exp } = jwt.decode(
      service.createAccessToken({ userId: 7, role: Role.USER }),
    ) as jwt.JwtPayload;

    expect(exp! - iat!).toBe(900);
  });

  describe('returns null for', () => {
    const payload = { userId: 1, role: Role.ADMIN };

    it.each([
      ['another secret', sign(payload, 'b'.repeat(48))],
      ['another issuer', sign(payload, SECRET, { issuer: 'evil' })],
      ['another audience', sign(payload, SECRET, { audience: 'someone-else' })],
      ['an expired token', sign(payload, SECRET, { expiresIn: -10 })],
      ['another algorithm', sign(payload, SECRET, { algorithm: 'HS512' })],
      ['an unsigned token', sign(payload, '', { algorithm: 'none' })],
      ['a role this app does not have', sign({ userId: 1, role: 'superuser' })],
      ['a payload without a user id', sign({ role: Role.ADMIN })],
      ['text that is not a token', 'not.a.jwt'],
    ])('%s', (_, token) => {
      expect(service.verifyAccessToken(token)).toBeNull();
    });
  });
});

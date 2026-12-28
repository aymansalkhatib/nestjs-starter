import { randomUUID } from 'node:crypto';

import { AuthPrincipalService } from 'core/auth/auth-principal.service';
import { Role } from 'domain/enums/role.enum';
import { AppJwtService } from 'infrastructure/jwt';
import { sha256 } from 'shared/utils/hash.util';
import { createConfigMock } from 'test-utils/test-helpers';

import { SessionEntity } from '../entities/session.entity';
import { SessionRepository, SessionSecret } from '../repositories/session.repository';
import { SessionService } from './session.service';

const MINUTE = 60_000;
const INVALID = { code: 'AUTH_INVALID_TOKEN' };

describe('SessionService', () => {
  const id = randomUUID();
  const repository = {
    create: jest.fn((row: object) => Promise.resolve({ id, ...row })),
    findById: jest.fn(),
    replaceSecret: jest.fn<Promise<boolean>, [string, string, SessionSecret]>(),
    deleteById: jest.fn().mockResolvedValue(undefined),
    deleteByAccount: jest.fn().mockResolvedValue(undefined),
    deleteExpired: jest.fn().mockResolvedValue(undefined),
  };
  const jwtService = { createAccessToken: jest.fn().mockReturnValue('access') };
  const principals = { findOne: jest.fn() };
  const service = new SessionService(
    repository as unknown as SessionRepository,
    jwtService as unknown as AppJwtService,
    principals as unknown as AuthPrincipalService,
    createConfigMock({ JWT_ACCESS_SECRET: 's'.repeat(48), JWT_REFRESH_EXPIRES_IN_SECONDS: 3600 }),
  );

  const saved = (fields: Partial<SessionEntity> = {}) => ({
    id,
    role: Role.USER,
    userId: 1,
    secretHash: sha256('current'),
    refreshedAt: new Date(Date.now() - 5 * MINUTE),
    expiresAt: new Date(Date.now() + MINUTE),
    ...fields,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findById.mockResolvedValue(saved());
    repository.replaceSecret.mockResolvedValue(true);
    principals.findOne.mockResolvedValue({ isActive: true });
  });

  it('opens a session and stores only the hash of its secret', async () => {
    const { accessToken, refreshToken } = await service.open(Role.ADMIN, 7);

    const [sessionId, secret] = refreshToken.split('.');
    const [[row]] = repository.create.mock.calls;
    expect({ accessToken, sessionId }).toEqual({ accessToken: 'access', sessionId: id });
    expect(jwtService.createAccessToken).toHaveBeenCalledWith({ role: Role.ADMIN, userId: 7 });
    expect(row).toEqual({
      role: Role.ADMIN,
      userId: 7,
      secretHash: sha256(secret),
      expiresAt: expect.any(Date),
    });
  });

  it('exchanges the token for one with another secret and a full lifetime', async () => {
    const { refreshToken, ...rest } = await service.refresh(`${id}.current`);

    expect(rest).toEqual({ role: Role.USER, accessToken: 'access' });
    const [replacedId, currentHash, next] = repository.replaceSecret.mock.calls[0];
    expect([replacedId, currentHash]).toEqual([id, sha256('current')]);
    expect(refreshToken).toMatch(new RegExp(`^${id}\\.`));
    expect(next.secretHash).toBe(sha256(refreshToken.split('.')[1]));
    expect(next.expiresAt.getTime() - Date.now()).toBeCloseTo(3_600_000, -3);
  });

  it.each([
    ['is not a refresh token', 'text', saved()],
    ['has no secret', `${id}.`, saved()],
    ['belongs to no session', `${id}.current`, null],
    ['has expired', `${id}.current`, saved({ expiresAt: new Date(Date.now() - 1) })],
  ])('refuses a token that %s', async (_, token, session) => {
    repository.findById.mockResolvedValue(session);

    await expect(service.refresh(token)).rejects.toMatchObject(INVALID);
    expect(repository.replaceSecret).not.toHaveBeenCalled();
    expect(repository.deleteById).not.toHaveBeenCalled();
  });

  it('closes the session when an earlier token comes back', async () => {
    await expect(service.refresh(`${id}.earlier`)).rejects.toMatchObject(INVALID);

    expect(repository.deleteById).toHaveBeenCalledWith(id);
  });

  describe('when the same token is sent again', () => {
    /** The session after `current` was exchanged, `ageMs` ago. */
    const exchanged = async (ageMs: number) => {
      const { refreshToken } = await service.refresh(`${id}.current`);
      const secretHash = sha256(refreshToken.split('.')[1]);
      const session = saved({ secretHash, refreshedAt: new Date(Date.now() - ageMs) });
      return { refreshToken, session };
    };

    it('gives the same new token for a minute', async () => {
      const { refreshToken, session } = await exchanged(50_000);
      repository.findById.mockResolvedValue(session);

      await expect(service.refresh(`${id}.current`)).resolves.toMatchObject({ refreshToken });
      expect(repository.replaceSecret).toHaveBeenCalledTimes(1);
    });

    it('closes the session after that', async () => {
      const { session } = await exchanged(61_000);
      repository.findById.mockResolvedValue(session);

      await expect(service.refresh(`${id}.current`)).rejects.toMatchObject(INVALID);
      expect(repository.deleteById).toHaveBeenCalledWith(id);
    });

    it('gives the slower of two parallel requests the token of the faster one', async () => {
      const { refreshToken, session } = await exchanged(0);
      repository.replaceSecret.mockResolvedValue(false);
      repository.findById.mockResolvedValueOnce(saved()).mockResolvedValueOnce(session);

      await expect(service.refresh(`${id}.current`)).resolves.toMatchObject({ refreshToken });
    });
  });

  it('refuses any other token within the minute, without closing the session', async () => {
    repository.findById.mockResolvedValue(saved({ refreshedAt: new Date() }));

    await expect(service.refresh(`${id}.earlier`)).rejects.toMatchObject(INVALID);

    expect(repository.deleteById).not.toHaveBeenCalled();
  });

  it('refuses a refresh that a sign-out overtook', async () => {
    repository.replaceSecret.mockResolvedValue(false);
    repository.findById.mockResolvedValueOnce(saved()).mockResolvedValueOnce(null);

    await expect(service.refresh(`${id}.current`)).rejects.toMatchObject(INVALID);
  });

  it.each([{ isActive: false }, null])('hands no token to an account that is %p', async (found) => {
    principals.findOne.mockResolvedValue(found);
    const disabled = { code: 'AUTH_ACCOUNT_DISABLED' };

    await expect(service.open(Role.USER, 1)).rejects.toMatchObject(disabled);
    await expect(service.refresh(`${id}.current`)).rejects.toMatchObject(disabled);
    expect(repository.create).not.toHaveBeenCalled();
    expect(jwtService.createAccessToken).not.toHaveBeenCalled();
  });

  it('closes a session with any of its tokens, and ignores text that is not one', async () => {
    await service.close(`${id}.earlier`);
    await service.close('text');

    expect(repository.deleteById.mock.calls).toEqual([[id]]);
  });

  it('closes every session of an account', async () => {
    await service.closeAll(Role.USER, 1);

    expect(repository.deleteByAccount).toHaveBeenCalledWith(Role.USER, 1);
  });

  it('cleans up every night', async () => {
    await service.deleteExpired();

    expect(repository.deleteExpired).toHaveBeenCalled();
  });
});

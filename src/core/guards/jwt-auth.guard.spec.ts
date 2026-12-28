import { Reflector } from '@nestjs/core';

import { AuthPrincipal } from 'core/auth/auth-principal.interface';
import { AuthPrincipalService } from 'core/auth/auth-principal.service';
import { ROLES_KEY } from 'core/decorators/protected.decorator';
import { IS_PUBLIC_KEY } from 'core/decorators/public.decorator';
import { Role } from 'domain/enums/role.enum';
import { AppJwtService } from 'infrastructure/jwt';
import { createExecutionContext, createRequest } from 'test-utils/test-helpers';

import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const principal: AuthPrincipal = { id: 1, role: Role.ADMIN, isActive: true };
  const jwtService = { verifyAccessToken: jest.fn() };
  const principals = { findOne: jest.fn() };

  beforeEach(() => {
    jwtService.verifyAccessToken.mockReturnValue({ userId: 1, role: Role.ADMIN, iat: 1000 });
    principals.findOne.mockResolvedValue(principal);
  });

  const run = async ({
    authorization = 'Bearer token',
    isPublic = false,
    roles = undefined as Role[] | undefined,
  } = {}) => {
    const metadata: Record<string, unknown> = { [IS_PUBLIC_KEY]: isPublic, [ROLES_KEY]: roles };
    const reflector = { getAllAndOverride: (key: string) => metadata[key] };
    const guard = new JwtAuthGuard(
      reflector as unknown as Reflector,
      jwtService as unknown as AppJwtService,
      principals as unknown as AuthPrincipalService,
    );
    const request = createRequest(authorization ? { authorization } : {}) as { user?: unknown };
    const isAllowed = await guard.canActivate(createExecutionContext(request));
    return { isAllowed, user: request.user };
  };

  it('opens a public route without reading the token', async () => {
    await expect(run({ isPublic: true, authorization: '' })).resolves.toEqual({
      isAllowed: true,
      user: undefined,
    });
    expect(jwtService.verifyAccessToken).not.toHaveBeenCalled();
  });

  it.each([
    ['any role', undefined],
    ['its role', [Role.USER, Role.ADMIN]],
  ])('lets an account into a route for %s and attaches it to the request', async (_, roles) => {
    await expect(run({ roles })).resolves.toEqual({ isAllowed: true, user: principal });
  });

  it.each(['', 'Basic abc', 'Bearer', 'Bearer a b'])(
    'asks for a token when the header is %p',
    async (authorization) => {
      await expect(run({ authorization })).rejects.toMatchObject({ code: 'AUTH_MISSING_TOKEN' });
    },
  );

  it('refuses a token that does not verify', async () => {
    jwtService.verifyAccessToken.mockReturnValue(null);

    await expect(run()).rejects.toMatchObject({ code: 'AUTH_INVALID_TOKEN' });
  });

  it('refuses another role', async () => {
    await expect(run({ roles: [Role.USER] })).rejects.toMatchObject({
      code: 'AUTH_FORBIDDEN_ROLE',
    });
  });

  it('refuses an account that is gone or disabled', async () => {
    principals.findOne.mockResolvedValueOnce(null);
    await expect(run()).rejects.toMatchObject({ code: 'AUTH_ACCOUNT_NOT_FOUND' });

    principals.findOne.mockResolvedValueOnce({ ...principal, isActive: false });
    await expect(run()).rejects.toMatchObject({ code: 'AUTH_ACCOUNT_DISABLED' });
  });

  it('refuses a token older than the account allows', async () => {
    principals.findOne.mockResolvedValueOnce({ ...principal, tokensValidFrom: 1001 });
    await expect(run()).rejects.toMatchObject({ code: 'AUTH_INVALID_TOKEN' });

    principals.findOne.mockResolvedValueOnce({ ...principal, tokensValidFrom: 1000 });
    await expect(run()).resolves.toMatchObject({ isAllowed: true });
  });
});

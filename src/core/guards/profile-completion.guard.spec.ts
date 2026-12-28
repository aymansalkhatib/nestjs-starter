import { AuthPrincipal } from 'core/auth/auth-principal.interface';
import { Role } from 'domain/enums/role.enum';
import { createExecutionContext, createRequest } from 'test-utils/test-helpers';

import { ProfileCompletionGuard } from './profile-completion.guard';

describe('ProfileCompletionGuard', () => {
  const run = (user: Partial<AuthPrincipal>) =>
    new ProfileCompletionGuard().canActivate(
      // Through JSON, the way the principal comes back from Redis.
      createExecutionContext(createRequest({}, { user: JSON.parse(JSON.stringify(user)) })),
    );

  it('stops an account that has not completed its profile', () => {
    expect(() => run({ role: Role.USER, isProfileCompleted: false })).toThrow(
      expect.objectContaining({ code: 'AUTH_PROFILE_NOT_COMPLETED' }),
    );
  });

  it('lets through a completed profile, and roles without one', () => {
    expect(run({ role: Role.USER, isProfileCompleted: true })).toBe(true);
    expect(run({ role: Role.ADMIN })).toBe(true);
  });
});

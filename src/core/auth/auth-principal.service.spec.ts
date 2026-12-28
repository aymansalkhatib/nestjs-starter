import { Role } from 'domain/enums/role.enum';
import { CacheService } from 'infrastructure/cache';

import { AuthPrincipal } from './auth-principal.interface';
import { AuthPrincipalService } from './auth-principal.service';

describe('AuthPrincipalService', () => {
  const principal: AuthPrincipal = { id: 7, role: Role.USER, isActive: true };
  const cache = {
    getOrSet: jest.fn((_key: string, load: () => Promise<unknown>) => load()),
    delete: jest.fn().mockResolvedValue(undefined),
  };
  let service: AuthPrincipalService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthPrincipalService(cache as unknown as CacheService);
  });

  it('loads an account through the resolver of its role, under a key of its own', async () => {
    const resolver = { findPrincipalById: jest.fn().mockResolvedValue(principal) };
    service.register(Role.USER, resolver);

    await expect(service.findOne(Role.USER, 7)).resolves.toBe(principal);
    expect(resolver.findPrincipalById).toHaveBeenCalledWith(7);

    await service.invalidate(Role.USER, 7);
    expect(cache.delete).toHaveBeenCalledWith(cache.getOrSet.mock.calls[0][0]);
  });

  it('refuses a second resolver for a role, and a role without one', () => {
    const resolver = { findPrincipalById: jest.fn() };
    service.register(Role.USER, resolver);

    expect(() => service.register(Role.USER, resolver)).toThrow('already has a resolver');
    expect(() => service.findOne(Role.ADMIN, 1)).toThrow('has no resolver');
  });
});

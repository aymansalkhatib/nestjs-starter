import { Injectable } from '@nestjs/common';

import { Role } from 'domain/enums/role.enum';
import { CacheService } from 'infrastructure/cache';

import { AuthPrincipal, AuthPrincipalResolver } from './auth-principal.interface';

// How long a change can go unnoticed when nothing invalidates the entry: one made directly in
// the database, or during a Redis outage.
const CACHE_TTL_SECONDS = 60;

/**
 * Loads the caller of a request, whatever its role. Each module that owns accounts
 * registers a resolver in `onModuleInit`, so core never imports a feature module.
 */
@Injectable()
export class AuthPrincipalService {
  private readonly resolvers = new Map<Role, AuthPrincipalResolver>();

  constructor(private readonly cache: CacheService) {}

  register(role: Role, resolver: AuthPrincipalResolver): void {
    if (this.resolvers.has(role)) throw new Error(`Role "${role}" already has a resolver`);
    this.resolvers.set(role, resolver);
  }

  findOne(role: Role, id: number): Promise<AuthPrincipal | null> {
    const resolver = this.resolvers.get(role);
    if (!resolver) throw new Error(`Role "${role}" has no resolver: register one on module init`);

    return this.cache.getOrSet(
      cacheKey(role, id),
      () => resolver.findPrincipalById(id),
      CACHE_TTL_SECONDS,
    );
  }

  /** Call it after changing anything an AuthPrincipal holds. */
  invalidate(role: Role, id: number): Promise<void> {
    return this.cache.delete(cacheKey(role, id));
  }
}

function cacheKey(role: Role, id: number): string {
  return `auth:principal:${role}:${id}`;
}

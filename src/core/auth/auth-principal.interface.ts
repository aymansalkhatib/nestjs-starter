import { Role } from 'domain/enums/role.enum';

/**
 * What the app knows about the caller of a request. Plain data on purpose: it is
 * cached as JSON, where a Date, a getter or a method would not survive.
 */
export interface AuthPrincipal {
  id: number;
  role: Role;
  isActive: boolean;
  /**
   * Unix seconds. Access tokens issued earlier are refused, so a change of password does not
   * have to wait until they expire.
   */
  tokensValidFrom?: number;
  /** Only for roles that complete a profile after signing up. */
  isProfileCompleted?: boolean;
}

/** Implemented by the service that owns the accounts of a role. */
export interface AuthPrincipalResolver {
  /** Returns null, and never throws, when the account does not exist. */
  findPrincipalById(id: number): Promise<AuthPrincipal | null>;
}

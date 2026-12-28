import { SetMetadata } from '@nestjs/common';

import { Role } from 'domain/enums/role.enum';

export const ROLES_KEY = 'roles';

/**
 * Limits a controller or a route to some roles. Authentication itself is global, so
 * a route without this decorator is open to any signed-in account.
 */
export const Protected = (...roles: [Role, ...Role[]]) => SetMetadata(ROLES_KEY, roles);

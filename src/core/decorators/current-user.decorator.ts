import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

import { AuthPrincipal } from 'core/auth/auth-principal.interface';

/** The signed-in account: `@CurrentUser() user: AuthPrincipal`, or one field, `@CurrentUser('id')`. */
export const CurrentUser = createParamDecorator(
  (field: keyof AuthPrincipal | undefined, context: ExecutionContext) => {
    const { user } = context.switchToHttp().getRequest<Request>();
    return field ? user?.[field] : user;
  },
);

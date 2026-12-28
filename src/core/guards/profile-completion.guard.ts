import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';

import { AppException } from 'core/exceptions/app.exception';

/** Stops accounts that still have to complete their profile. Use `@RequireCompletedProfile()`. */
@Injectable()
export class ProfileCompletionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<Request>();
    // Undefined for roles without onboarding: only an explicit false blocks.
    if (user?.isProfileCompleted === false) {
      throw AppException.forbidden('auth.errors.profile_not_completed');
    }
    return true;
  }
}

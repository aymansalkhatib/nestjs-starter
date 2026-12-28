import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { JwtAuthGuard } from 'core/guards/jwt-auth.guard';

import { AuthPrincipalService } from './auth-principal.service';
import { PasswordService } from './password.service';

/**
 * JwtAuthGuard is global, so authentication fails closed: a route needs a valid
 * token unless it is marked `@Public()`.
 */
@Global()
@Module({
  providers: [
    AuthPrincipalService,
    PasswordService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
  exports: [AuthPrincipalService, PasswordService],
})
export class CoreAuthModule {}

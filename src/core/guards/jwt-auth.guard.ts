import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { AuthPrincipal } from 'core/auth/auth-principal.interface';
import { AuthPrincipalService } from 'core/auth/auth-principal.service';
import { ROLES_KEY } from 'core/decorators/protected.decorator';
import { IS_PUBLIC_KEY } from 'core/decorators/public.decorator';
import { AppException } from 'core/exceptions/app.exception';
import { Role } from 'domain/enums/role.enum';
import { AccessTokenClaims, AppJwtService } from 'infrastructure/jwt';

const BEARER_PATTERN = /^Bearer (\S+)$/i;

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: AppJwtService,
    private readonly principals: AuthPrincipalService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.readMetadata<boolean>(context, IS_PUBLIC_KEY)) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const claims = this.readToken(request);

    const allowedRoles = this.readMetadata<Role[]>(context, ROLES_KEY) ?? [];
    if (allowedRoles.length > 0 && !allowedRoles.includes(claims.role)) {
      throw AppException.forbidden('auth.errors.forbidden_role');
    }

    request.user = await this.findPrincipal(claims);
    return true;
  }

  private readToken(request: Request): AccessTokenClaims {
    const token = BEARER_PATTERN.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw AppException.unauthorized('auth.errors.missing_token');

    const claims = this.jwtService.verifyAccessToken(token);
    if (!claims) throw AppException.unauthorized('auth.errors.invalid_token');
    return claims;
  }

  /** The token was right when it was issued. The account may have changed since. */
  private async findPrincipal({ role, userId, iat }: AccessTokenClaims): Promise<AuthPrincipal> {
    const principal = await this.principals.findOne(role, userId);
    if (!principal) throw AppException.unauthorized('auth.errors.account_not_found');

    const { isActive, tokensValidFrom = 0 } = principal;
    if (!isActive) throw AppException.unauthorized('auth.errors.account_disabled');
    if (iat < tokensValidFrom) throw AppException.unauthorized('auth.errors.invalid_token');
    return principal;
  }

  private readMetadata<T>(context: ExecutionContext, key: string): T | undefined {
    return this.reflector.getAllAndOverride<T | undefined>(key, [
      context.getHandler(),
      context.getClass(),
    ]);
  }
}

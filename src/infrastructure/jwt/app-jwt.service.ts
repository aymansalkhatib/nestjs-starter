import { Injectable } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

import { Role } from 'domain/enums/role.enum';

import { AppConfigService } from '../config';

const accessTokenClaimsSchema = z.object({
  userId: z.number().int().positive(),
  role: z.enum(Role),
  /** When the token was issued, in Unix seconds. */
  iat: z.number(),
});

export type AccessTokenClaims = z.infer<typeof accessTokenClaimsSchema>;

/** Signs and verifies access tokens. Refresh tokens are opaque: see RefreshTokenService. */
@Injectable()
export class AppJwtService {
  constructor(private readonly config: AppConfigService) {}

  createAccessToken(payload: Omit<AccessTokenClaims, 'iat'>): string {
    return jwt.sign(payload, this.config.get('JWT_ACCESS_SECRET'), {
      algorithm: 'HS256',
      expiresIn: this.config.get('JWT_ACCESS_EXPIRES_IN_SECONDS'),
      issuer: this.config.get('JWT_ISSUER'),
      audience: this.config.get('JWT_AUDIENCE'),
    });
  }

  /** Returns null for a token that is malformed, expired, or not issued by this app. */
  verifyAccessToken(token: string): AccessTokenClaims | null {
    try {
      const claims = jwt.verify(token, this.config.get('JWT_ACCESS_SECRET'), {
        // Pinned, so a token cannot choose a weaker algorithm for its own check.
        algorithms: ['HS256'],
        issuer: this.config.get('JWT_ISSUER'),
        audience: this.config.get('JWT_AUDIENCE'),
      });
      return accessTokenClaimsSchema.parse(claims);
    } catch {
      return null;
    }
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { isUUID } from 'class-validator';

import { AuthPrincipalService } from 'core/auth/auth-principal.service';
import { AppException } from 'core/exceptions/app.exception';
import { Role } from 'domain/enums/role.enum';
import { AppConfigService } from 'infrastructure/config';
import { AppJwtService } from 'infrastructure/jwt';
import { isEqualConstantTime, sha256 } from 'shared/utils/hash.util';
import { generateOpaqueToken } from 'shared/utils/token.util';

import { SessionEntity } from '../entities/session.entity';
import { SessionRepository, SessionSecret } from '../repositories/session.repository';

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

// A client may send one refresh token twice at once. Any later, somebody copied it.
const REUSE_LEEWAY_MS = 10_000;

/**
 * Signs accounts of any role in and out. The one place that hands out tokens, so
 * the one place that turns a disabled account away.
 */
@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly jwtService: AppJwtService,
    private readonly principals: AuthPrincipalService,
    private readonly config: AppConfigService,
  ) {}

  /** The caller has already checked the password or the code of the account. */
  async open(role: Role, userId: number): Promise<SessionTokens> {
    await this.assertActive(role, userId);

    const secret = generateOpaqueToken();
    const session = await this.sessionRepository.create({ role, userId, ...this.toRow(secret) });
    return this.buildTokens(session, secret);
  }

  /** Exchanges a refresh token for new tokens. Each one works once. */
  async refresh(refreshToken: string): Promise<SessionTokens & { role: Role }> {
    const secret = generateOpaqueToken();
    const session = await this.replaceSecret(refreshToken, secret);
    if (!session) throw AppException.unauthorized('auth.errors.invalid_token');

    await this.assertActive(session.role, session.userId);
    return { role: session.role, ...this.buildTokens(session, secret) };
  }

  /** Accepts any token of the session, even one already exchanged, and ignores the unknown. */
  async close(refreshToken: string): Promise<void> {
    const token = parseRefreshToken(refreshToken);
    if (token) await this.sessionRepository.deleteById(token.id);
  }

  closeAll(role: Role, userId: number): Promise<void> {
    return this.sessionRepository.deleteByAccount(role, userId);
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  deleteExpired(): Promise<void> {
    return this.sessionRepository.deleteExpired();
  }

  /** Null unless the token is the latest one of a live session. */
  private async replaceSecret(
    refreshToken: string,
    nextSecret: string,
  ): Promise<SessionEntity | null> {
    const token = parseRefreshToken(refreshToken);
    const session = token && (await this.sessionRepository.findById(token.id));
    if (!session || session.expiresAt <= new Date()) return null;

    if (!isEqualConstantTime(sha256(token.secret), session.secretHash)) {
      await this.closeIfCopied(session);
      return null;
    }
    const { id, secretHash } = session;
    const isReplaced = await this.sessionRepository.replaceSecret(
      id,
      secretHash,
      this.toRow(nextSecret),
    );
    return isReplaced ? session : null;
  }

  /** An earlier token came back: the client or a thief holds a copy, and nobody can tell which. */
  private async closeIfCopied({ id, role, userId, refreshedAt }: SessionEntity): Promise<void> {
    if (Date.now() - refreshedAt.getTime() < REUSE_LEEWAY_MS) return;

    await this.sessionRepository.deleteById(id);
    this.logger.warn(`Refresh token of ${role} ${userId} used twice, session closed`);
  }

  private async assertActive(role: Role, userId: number): Promise<void> {
    const principal = await this.principals.findOne(role, userId);
    if (!principal?.isActive) throw AppException.unauthorized('auth.errors.account_disabled');
  }

  private toRow(secret: string): SessionSecret {
    const lifetimeMs = this.config.get('JWT_REFRESH_EXPIRES_IN_SECONDS') * 1000;
    return { secretHash: sha256(secret), expiresAt: new Date(Date.now() + lifetimeMs) };
  }

  private buildTokens({ id, role, userId }: SessionEntity, secret: string): SessionTokens {
    return {
      accessToken: this.jwtService.createAccessToken({ userId, role }),
      refreshToken: `${id}.${secret}`,
    };
  }
}

function parseRefreshToken(token: string): { id: string; secret: string } | null {
  const [id, secret] = token.split('.');
  return isUUID(id) && secret ? { id, secret } : null;
}

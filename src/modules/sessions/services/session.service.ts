import { createHmac } from 'node:crypto';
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

interface RefreshToken {
  id: string;
  secret: string;
}

// Longer than apps wait for an answer, so that a client whose answer was lost can ask again.
// A token that comes back any later was copied.
const RETRY_WINDOW_MS = 60_000;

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

  /**
   * Exchanges a refresh token for new tokens. Asking again with the same one gives the same
   * new refresh token for a minute: on a weak network the first answer may never arrive.
   */
  async refresh(refreshToken: string): Promise<SessionTokens & { role: Role }> {
    const token = parseRefreshToken(refreshToken);
    const nextSecret = token && this.deriveNextSecret(token);
    const session = token && nextSecret && (await this.exchange(token, nextSecret));
    if (!session) throw AppException.unauthorized('auth.errors.invalid_token');

    await this.assertActive(session.role, session.userId);
    return { role: session.role, ...this.buildTokens(session, nextSecret) };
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

  /** Null unless the token is the latest one of a live session, or was until a moment ago. */
  private async exchange(token: RefreshToken, nextSecret: string): Promise<SessionEntity | null> {
    const session = await this.sessionRepository.findById(token.id);
    if (!session || session.expiresAt <= new Date()) return null;

    if (!holdsSecret(session, token.secret)) return this.acceptRetry(session, nextSecret);

    const { id, secretHash } = session;
    if (await this.sessionRepository.replaceSecret(id, secretHash, this.toRow(nextSecret))) {
      return session;
    }
    // A parallel request with the same token was faster, or a sign-out was.
    const current = await this.sessionRepository.findById(id);
    return current && this.acceptRetry(current, nextSecret);
  }

  private async acceptRetry(
    session: SessionEntity,
    nextSecret: string,
  ): Promise<SessionEntity | null> {
    const isRecent = Date.now() - session.refreshedAt.getTime() < RETRY_WINDOW_MS;
    if (isRecent) return holdsSecret(session, nextSecret) ? session : null;

    // The client or a thief holds a copy, and nobody can tell which.
    const { id, role, userId } = session;
    await this.sessionRepository.deleteById(id);
    this.logger.warn(`Refresh token of ${role} ${userId} used twice, session closed`);
    return null;
  }

  /**
   * The same token always leads to the same next one, so a repeated request can be answered
   * although only hashes are stored. Without the key nobody can compute it.
   */
  private deriveNextSecret({ id, secret }: RefreshToken): string {
    return createHmac('sha256', this.config.get('JWT_ACCESS_SECRET'))
      .update(`refresh|${id}|${secret}`)
      .digest('base64url');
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

function holdsSecret(session: SessionEntity, secret: string): boolean {
  return isEqualConstantTime(sha256(secret), session.secretHash);
}

function parseRefreshToken(token: string): RefreshToken | null {
  const [id, secret] = token.split('.');
  return isUUID(id) && secret ? { id, secret } : null;
}

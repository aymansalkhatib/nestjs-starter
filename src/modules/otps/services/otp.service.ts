import { createHmac, randomInt } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { AppException } from 'core/exceptions/app.exception';
import { AppConfigService } from 'infrastructure/config';
import { getSqlState, SqlState } from 'infrastructure/database';
import { OtpSender } from 'infrastructure/otp-sender';
import { isEqualConstantTime } from 'shared/utils/hash.util';

import { OtpPurpose } from '../enums/otp-purpose.enum';
import { OtpRepository } from '../repositories/otp.repository';

// A slow provider must not hold the request. The code stays valid if it arrives late.
const DELIVERY_TIMEOUT_MS = 5_000;

export interface IssuedOtp {
  expiresAt: Date;
  cooldownSeconds: number;
  /** False when the provider refused the message or did not answer in time. */
  isSent: boolean;
}

/** Sends one-time codes to phones and checks them. */
@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private readonly otpRepository: OtpRepository,
    private readonly config: AppConfigService,
    private readonly sender: OtpSender,
  ) {}

  async issue(phone: string, purpose: OtpPurpose): Promise<IssuedOtp> {
    await this.assertNotLocked(phone, purpose);
    await this.assertCooledDown(phone, purpose);
    await this.assertBelowIssueLimit(phone, purpose);

    const code = this.config.get('OTP_FIXED_CODE') ?? this.generateCode();
    const expiresAt = secondsFromNow(this.config.get('OTP_TTL_SECONDS'));
    await this.save(phone, purpose, code, expiresAt);

    return {
      expiresAt,
      cooldownSeconds: this.config.get('OTP_RESEND_COOLDOWN_SECONDS'),
      isSent: await this.deliver(phone, code),
    };
  }

  /** Resolves when the code is right. Every code works once. */
  async verify(phone: string, purpose: OtpPurpose, code: string): Promise<void> {
    await this.assertNotLocked(phone, purpose);

    const otp = await this.otpRepository.findLive(phone, purpose);
    if (!otp) throw AppException.unauthorized('otp.errors.no_active_code');

    const maxAttempts = this.config.get('OTP_MAX_VERIFY_ATTEMPTS');
    if (!(await this.otpRepository.takeAttempt(otp.id, maxAttempts))) {
      throw AppException.unauthorized('otp.errors.too_many_attempts');
    }
    if (!isEqualConstantTime(this.hash(phone, code), otp.codeHash)) {
      throw AppException.unauthorized('otp.errors.invalid_code');
    }
    if (!(await this.otpRepository.consume(otp.id))) {
      throw AppException.unauthorized('otp.errors.no_active_code');
    }
  }

  /** Keeps the rows the limits below still count. */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  deleteStale(): Promise<void> {
    const longestWindow = Math.max(
      this.config.get('OTP_PHONE_LOCK_WINDOW_SECONDS'),
      this.config.get('OTP_ISSUE_WINDOW_SECONDS'),
    );
    return this.otpRepository.deleteCreatedBefore(secondsFromNow(-longestWindow));
  }

  private async save(
    phone: string,
    purpose: OtpPurpose,
    code: string,
    expiresAt: Date,
  ): Promise<void> {
    const seconds = this.config.get('OTP_RESEND_COOLDOWN_SECONDS');
    try {
      const otp = { phone, purpose, codeHash: this.hash(phone, code), expiresAt };
      await this.otpRepository.replaceLive(otp, secondsFromNow(-seconds));
    } catch (error) {
      // A parallel request for the same phone got there first and its code is on the way.
      if (getSqlState(error) === SqlState.UNIQUE_VIOLATION) {
        throw AppException.tooManyRequests('otp.errors.resend_cooldown', { seconds });
      }
      throw error;
    }
  }

  private async deliver(phone: string, code: string): Promise<boolean> {
    const timeout = AbortSignal.timeout(DELIVERY_TIMEOUT_MS);
    const timedOut = new Promise<never>((_, reject) => {
      timeout.onabort = () => reject(new Error(`No answer in ${DELIVERY_TIMEOUT_MS}ms`));
    });
    try {
      await Promise.race([this.sender.send(phone, code), timedOut]);
      return true;
    } catch (error) {
      this.logger.error(`Code for ...${phone.slice(-4)} not delivered: ${String(error)}`);
      return false;
    }
  }

  private generateCode(): string {
    const length = this.config.get('OTP_CODE_LENGTH');
    return String(randomInt(10 ** length)).padStart(length, '0');
  }

  // Keyed: a six-digit code behind a plain hash is found in milliseconds by anyone who
  // can read the table.
  private hash(phone: string, code: string): string {
    return createHmac('sha256', this.config.get('JWT_ACCESS_SECRET'))
      .update(`otp|${phone}|${code}`)
      .digest('hex');
  }

  /** Counts wrong guesses across codes, so asking for a new code does not reset them. */
  private async assertNotLocked(phone: string, purpose: OtpPurpose): Promise<void> {
    const windowSeconds = this.config.get('OTP_PHONE_LOCK_WINDOW_SECONDS');
    const failures = await this.otpRepository.countFailuresSince(
      phone,
      purpose,
      secondsFromNow(-windowSeconds),
    );
    if (failures >= this.config.get('OTP_PHONE_MAX_FAILURES_PER_WINDOW')) {
      const minutes = Math.ceil(windowSeconds / 60);
      throw AppException.tooManyRequests('otp.errors.phone_locked', { minutes });
    }
  }

  private async assertCooledDown(phone: string, purpose: OtpPurpose): Promise<void> {
    const latest = await this.otpRepository.findLatest(phone, purpose);
    if (!latest || latest.consumedAt) return;

    const elapsedSeconds = (Date.now() - latest.createdAt.getTime()) / 1000;
    const seconds = Math.ceil(this.config.get('OTP_RESEND_COOLDOWN_SECONDS') - elapsedSeconds);
    if (seconds > 0) throw AppException.tooManyRequests('otp.errors.resend_cooldown', { seconds });
  }

  private async assertBelowIssueLimit(phone: string, purpose: OtpPurpose): Promise<void> {
    const windowSeconds = this.config.get('OTP_ISSUE_WINDOW_SECONDS');
    const issued = await this.otpRepository.countIssuedSince(
      phone,
      purpose,
      secondsFromNow(-windowSeconds),
    );
    if (issued >= this.config.get('OTP_MAX_ISSUES_PER_WINDOW')) {
      const minutes = Math.ceil(windowSeconds / 60);
      throw AppException.tooManyRequests('otp.errors.issue_rate_exceeded', { minutes });
    }
  }
}

function secondsFromNow(seconds: number): Date {
  return new Date(Date.now() + seconds * 1000);
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, LessThanOrEqual, MoreThan, Repository } from 'typeorm';

import { OtpEntity } from '../entities/otp.entity';
import { OtpPurpose } from '../enums/otp-purpose.enum';

export type NewOtp = Pick<OtpEntity, 'phone' | 'purpose' | 'codeHash' | 'expiresAt'>;

@Injectable()
export class OtpRepository {
  constructor(
    @InjectRepository(OtpEntity)
    private readonly repo: Repository<OtpEntity>,
  ) {}

  /**
   * Saves a new code and retires the live one, unless that one is newer than `cooldownStart`.
   * It then stays, and the insert fails on the unique index: of many parallel requests, one
   * gets through.
   */
  async replaceLive(otp: NewOtp, cooldownStart: Date): Promise<void> {
    const { phone, purpose } = otp;
    await this.repo.manager.transaction(async (manager) => {
      await manager.update(
        OtpEntity,
        { phone, purpose, consumedAt: IsNull(), createdAt: LessThanOrEqual(cooldownStart) },
        { consumedAt: new Date() },
      );
      await manager.insert(OtpEntity, otp);
    });
  }

  findLive(phone: string, purpose: OtpPurpose): Promise<OtpEntity | null> {
    return this.repo.findOneBy({
      phone,
      purpose,
      consumedAt: IsNull(),
      expiresAt: MoreThan(new Date()),
    });
  }

  findLatest(phone: string, purpose: OtpPurpose): Promise<OtpEntity | null> {
    return this.repo.findOne({ where: { phone, purpose }, order: { id: 'DESC' } });
  }

  /**
   * Counts a guess before it is checked. Returns false when none is left. One atomic
   * statement, so parallel guesses cannot all slip under the limit.
   */
  async takeAttempt(id: string, maxAttempts: number): Promise<boolean> {
    const { affected } = await this.repo.update(
      { id, consumedAt: IsNull(), attempts: LessThan(maxAttempts) },
      { attempts: () => 'attempts + 1' },
    );
    return affected === 1;
  }

  /**
   * Uses up a code after a correct guess, which then no longer counts as a wrong
   * one. Returns false when another request has just used the same code.
   */
  async consume(id: string): Promise<boolean> {
    const { affected } = await this.repo.update(
      { id, consumedAt: IsNull() },
      { consumedAt: new Date(), attempts: () => 'attempts - 1' },
    );
    return affected === 1;
  }

  countIssuedSince(phone: string, purpose: OtpPurpose, since: Date): Promise<number> {
    return this.repo.countBy({ phone, purpose, createdAt: MoreThan(since) });
  }

  /** Wrong guesses for a phone across all its codes. */
  async countFailuresSince(phone: string, purpose: OtpPurpose, since: Date): Promise<number> {
    const failures = await this.repo.sum('attempts', {
      phone,
      purpose,
      createdAt: MoreThan(since),
    });
    return failures ?? 0;
  }

  async deleteCreatedBefore(cutoff: Date): Promise<void> {
    await this.repo.delete({ createdAt: LessThan(cutoff) });
  }
}

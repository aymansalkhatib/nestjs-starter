import { EnvironmentConfig } from 'infrastructure/config';
import { createConfigMock } from 'test-utils/test-helpers';

import { OtpPurpose } from '../enums/otp-purpose.enum';
import { NewOtp, OtpRepository } from '../repositories/otp.repository';
import { OtpService } from './otp.service';

const PHONE = '+963936000001';
const ENV: Partial<EnvironmentConfig> = {
  JWT_ACCESS_SECRET: 's'.repeat(32),
  OTP_CODE_LENGTH: 6,
  OTP_TTL_SECONDS: 300,
  OTP_RESEND_COOLDOWN_SECONDS: 60,
  OTP_MAX_VERIFY_ATTEMPTS: 5,
  OTP_PHONE_LOCK_WINDOW_SECONDS: 14_400,
  OTP_PHONE_MAX_FAILURES_PER_WINDOW: 30,
  OTP_ISSUE_WINDOW_SECONDS: 3600,
  OTP_MAX_ISSUES_PER_WINDOW: 3,
};

describe('OtpService', () => {
  const repository = {
    replaceLive: jest.fn<Promise<void>, [NewOtp, Date]>(),
    findLive: jest.fn(),
    findLatest: jest.fn(),
    takeAttempt: jest.fn(),
    consume: jest.fn(),
    countIssuedSince: jest.fn(),
    countFailuresSince: jest.fn(),
    deleteCreatedBefore: jest.fn<Promise<void>, [Date]>().mockResolvedValue(undefined),
  };
  const sender = { send: jest.fn<Promise<void>, [string, string]>() };
  const createService = (env = ENV) =>
    new OtpService(repository as unknown as OtpRepository, createConfigMock(env), sender);
  const service = createService();

  beforeEach(() => {
    jest.clearAllMocks();
    repository.replaceLive.mockResolvedValue(undefined);
    repository.findLatest.mockResolvedValue(null);
    repository.takeAttempt.mockResolvedValue(true);
    repository.consume.mockResolvedValue(true);
    repository.countIssuedSince.mockResolvedValue(0);
    repository.countFailuresSince.mockResolvedValue(0);
    sender.send.mockResolvedValue(undefined);
  });

  afterEach(() => jest.useRealTimers());

  const issue = (target = service) => target.issue(PHONE, OtpPurpose.USER_LOGIN);
  const verify = (code: string) => service.verify(PHONE, OtpPurpose.USER_LOGIN, code);

  describe('issue', () => {
    it('sends a random code and stores only a keyed hash of it', async () => {
      await expect(issue()).resolves.toEqual({
        isSent: true,
        cooldownSeconds: 60,
        expiresAt: expect.any(Date),
      });

      const [[, code]] = sender.send.mock.calls;
      const [[stored, cooldownStart]] = repository.replaceLive.mock.calls;
      expect(code).toMatch(/^\d{6}$/);
      expect(stored.codeHash).toMatch(/^[0-9a-f]{64}$/);
      expect(Date.now() - cooldownStart.getTime()).toBeCloseTo(60_000, -3);

      await issue(
        createService({ ...ENV, JWT_ACCESS_SECRET: 'another'.repeat(5), OTP_FIXED_CODE: code }),
      );
      expect(repository.replaceLive.mock.calls[1][0].codeHash).not.toBe(stored.codeHash);
    });

    it('uses the fixed code of the environment when there is one', async () => {
      await issue(createService({ ...ENV, OTP_FIXED_CODE: '000000' }));

      expect(sender.send).toHaveBeenCalledWith(PHONE, '000000');
    });

    it('asks to wait while the last code is recent and unused', async () => {
      const latest = { createdAt: new Date(Date.now() - 20_500), consumedAt: null };
      repository.findLatest.mockResolvedValue(latest);
      await expect(issue()).rejects.toMatchObject({
        code: 'OTP_RESEND_COOLDOWN',
        args: { seconds: 40 },
      });

      repository.findLatest.mockResolvedValue({ ...latest, consumedAt: new Date() });
      await expect(issue()).resolves.toMatchObject({ isSent: true });
    });

    it('stops at the limit of codes per phone', async () => {
      repository.countIssuedSince.mockResolvedValue(3);

      await expect(issue()).rejects.toMatchObject({
        code: 'OTP_ISSUE_RATE_EXCEEDED',
        args: { minutes: 60 },
      });
      expect(sender.send).not.toHaveBeenCalled();
    });

    it('sends nothing when a parallel request saved its code first', async () => {
      repository.replaceLive.mockRejectedValue(
        Object.assign(new Error('duplicate'), { code: '23505' }),
      );

      await expect(issue()).rejects.toMatchObject({ code: 'OTP_RESEND_COOLDOWN' });
      expect(sender.send).not.toHaveBeenCalled();
    });

    it('passes on any other failure of the database', async () => {
      repository.replaceLive.mockRejectedValue(new Error('offline'));

      await expect(issue()).rejects.toThrow('offline');
    });

    it('reports a code the provider refused', async () => {
      sender.send.mockRejectedValue(new Error('provider down'));

      await expect(issue()).resolves.toMatchObject({ isSent: false });
    });

    it('does not wait for a provider that hangs', async () => {
      const clock = new AbortController();
      const timeout = jest.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal);
      sender.send.mockImplementation(() => {
        setImmediate(() => clock.abort());
        return new Promise(() => undefined);
      });

      await expect(issue()).resolves.toMatchObject({ isSent: false });
      expect(timeout).toHaveBeenCalledWith(5_000);
      timeout.mockRestore();
    });
  });

  describe('verify', () => {
    beforeEach(async () => {
      await issue(createService({ ...ENV, OTP_FIXED_CODE: '123456' }));
      const [[{ codeHash }]] = repository.replaceLive.mock.calls;
      repository.findLive.mockResolvedValue({ id: '1', codeHash });
    });

    it('accepts the right code and uses it up', async () => {
      await expect(verify('123456')).resolves.toBeUndefined();

      expect(repository.consume).toHaveBeenCalledWith('1');
    });

    it('counts a guess before it compares, and refuses a wrong one', async () => {
      await expect(verify('654321')).rejects.toMatchObject({ code: 'OTP_INVALID_CODE' });

      expect(repository.takeAttempt).toHaveBeenCalledWith('1', 5);
      expect(repository.consume).not.toHaveBeenCalled();
    });

    it('refuses even the right code when no guess is left', async () => {
      repository.takeAttempt.mockResolvedValue(false);

      await expect(verify('123456')).rejects.toMatchObject({ code: 'OTP_TOO_MANY_ATTEMPTS' });
    });

    it('refuses a code that is gone, or that a parallel request has just used', async () => {
      repository.consume.mockResolvedValue(false);
      await expect(verify('123456')).rejects.toMatchObject({ code: 'OTP_NO_ACTIVE_CODE' });

      repository.findLive.mockResolvedValue(null);
      await expect(verify('123456')).rejects.toMatchObject({ code: 'OTP_NO_ACTIVE_CODE' });
    });
  });

  it('locks a phone after too many wrong guesses across codes', async () => {
    repository.countFailuresSince.mockResolvedValue(30);
    const locked = { code: 'OTP_PHONE_LOCKED', args: { minutes: 240 } };

    await expect(issue()).rejects.toMatchObject(locked);
    await expect(verify('123456')).rejects.toMatchObject(locked);
  });

  it('keeps the rows its limits still count when it cleans up', async () => {
    await service.deleteStale();

    const [[cutoff]] = repository.deleteCreatedBefore.mock.calls;
    expect(Date.now() - cutoff.getTime()).toBeCloseTo(14_400_000, -3);
  });
});

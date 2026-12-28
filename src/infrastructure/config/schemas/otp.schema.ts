import { z } from 'zod';

import { Environment } from '../environment.enum';

export const otpSchema = z.object({
  OTP_CODE_LENGTH: z.coerce.number().int().min(4).max(10).default(6),
  OTP_TTL_SECONDS: z.coerce.number().int().positive().default(300),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce.number().int().positive().default(60),

  // Wrong guesses allowed per code, then per phone across codes, so asking for a
  // new code does not reset the count.
  OTP_MAX_VERIFY_ATTEMPTS: z.coerce.number().int().positive().default(5),
  OTP_PHONE_LOCK_WINDOW_SECONDS: z.coerce.number().int().positive().default(14_400),
  OTP_PHONE_MAX_FAILURES_PER_WINDOW: z.coerce.number().int().positive().default(30),

  // Codes sent per phone, so nobody can flood a number with messages.
  OTP_ISSUE_WINDOW_SECONDS: z.coerce.number().int().positive().default(3600),
  OTP_MAX_ISSUES_PER_WINDOW: z.coerce.number().int().positive().default(3),

  // Development and test only: every issued code becomes this value.
  OTP_FIXED_CODE: z.string().regex(/^\d*$/, 'digits only').optional(),
});

export function refineOtp(
  env: z.infer<typeof otpSchema> & { NODE_ENV: Environment },
  ctx: z.RefinementCtx,
): void {
  if (env.NODE_ENV === Environment.PRODUCTION && env.OTP_FIXED_CODE) {
    ctx.addIssue({
      code: 'custom',
      path: ['OTP_FIXED_CODE'],
      message: 'remove it in production: it would make every code identical',
    });
  }
}

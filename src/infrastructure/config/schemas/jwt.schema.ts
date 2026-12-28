import { z } from 'zod';

export const jwtSchema = z.object({
  // HS256 key: at least as long as the 256-bit hash it feeds.
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN_SECONDS: z.coerce.number().int().positive(),
  JWT_REFRESH_EXPIRES_IN_SECONDS: z.coerce.number().int().positive(),

  // Checked on every request, so a token issued for another service is rejected here.
  JWT_ISSUER: z.string().min(1),
  JWT_AUDIENCE: z.string().min(1),
});

import { z } from 'zod';

const seconds = () => z.coerce.number().int().positive().default(60);
const requests = (limit: number) => z.coerce.number().int().positive().default(limit);

/** Requests allowed per IP within each window. */
export const throttleSchema = z.object({
  THROTTLE_TTL_SECONDS: seconds(),
  THROTTLE_LIMIT: requests(100),

  // Routes marked @AuthThrottle(): login, OTP, refresh.
  AUTH_THROTTLE_TTL_SECONDS: seconds(),
  AUTH_THROTTLE_LIMIT: requests(5),

  // Routes marked @UploadThrottle().
  UPLOAD_THROTTLE_TTL_SECONDS: seconds(),
  UPLOAD_THROTTLE_LIMIT: requests(10),
});

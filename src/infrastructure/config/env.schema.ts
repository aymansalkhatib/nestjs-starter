import { z } from 'zod';

import { Environment } from './environment.enum';
import {
  authSchema,
  cacheSchema,
  databaseSchema,
  jwtSchema,
  notificationsSchema,
  otpSchema,
  phoneSchema,
  refineCache,
  refineOtp,
  refineSecurity,
  refineStorage,
  securitySchema,
  serverSchema,
  storageSchema,
  throttleSchema,
} from './schemas';

// The committed env files mark every secret with this text. Reaching production
// with one of them would mean running on a secret anyone can read on GitHub.
const PLACEHOLDER_PATTERN = /change_me/i;

export const environmentSchema = z
  .object({
    ...serverSchema.shape,
    ...securitySchema.shape,
    ...throttleSchema.shape,
    ...databaseSchema.shape,
    ...jwtSchema.shape,
    ...authSchema.shape,
    ...otpSchema.shape,
    ...phoneSchema.shape,
    ...cacheSchema.shape,
    ...storageSchema.shape,
    ...notificationsSchema.shape,
  })
  .superRefine(refineSecurity)
  .superRefine(refineOtp)
  .superRefine(refineCache)
  .superRefine(refineStorage)
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== Environment.PRODUCTION) return;

    for (const [key, value] of Object.entries(env)) {
      if (PLACEHOLDER_PATTERN.test(JSON.stringify(value))) {
        ctx.addIssue({ code: 'custom', path: [key], message: 'still holds a placeholder value' });
      }
    }
  });

export type EnvironmentConfig = z.infer<typeof environmentSchema>;

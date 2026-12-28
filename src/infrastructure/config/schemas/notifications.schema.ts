import { z } from 'zod';

const serviceAccountSchema = z.object({
  project_id: z.string().min(1),
  client_email: z.string().min(1),
  private_key: z.string().min(1),
});

export const notificationsSchema = z.object({
  // Service-account JSON on one line. Unset turns push notifications off; a
  // malformed value stops the boot instead of silently dropping every push.
  NOTIFICATIONS_FIREBASE_SERVICE_ACCOUNT: z
    .string()
    .transform((value, ctx): unknown => {
      try {
        return JSON.parse(value);
      } catch {
        ctx.addIssue({ code: 'custom', message: 'not valid JSON' });
        return z.NEVER;
      }
    })
    .pipe(serviceAccountSchema)
    .optional(),
});

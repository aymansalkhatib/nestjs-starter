import { z } from 'zod';

export enum StorageDriver {
  LOCAL = 'local',
  SUPABASE = 'supabase',
}

export const storageSchema = z.object({
  STORAGE_DRIVER: z.enum(StorageDriver).default(StorageDriver.LOCAL),

  STORAGE_LOCAL_PATH: z.string().min(1).optional(),
  // Signs the temporary links of private files.
  STORAGE_LOCAL_SIGNING_SECRET: z.string().min(32).optional(),

  STORAGE_SUPABASE_URL: z.url().optional(),
  STORAGE_SUPABASE_SECRET_KEY: z.string().min(1).optional(),
  STORAGE_SUPABASE_BUCKET_PUBLIC: z.string().min(1).optional(),
  STORAGE_SUPABASE_BUCKET_PRIVATE: z.string().min(1).optional(),
});

const REQUIRED_KEYS = {
  [StorageDriver.LOCAL]: ['STORAGE_LOCAL_PATH', 'STORAGE_LOCAL_SIGNING_SECRET'],
  [StorageDriver.SUPABASE]: [
    'STORAGE_SUPABASE_URL',
    'STORAGE_SUPABASE_SECRET_KEY',
    'STORAGE_SUPABASE_BUCKET_PUBLIC',
    'STORAGE_SUPABASE_BUCKET_PRIVATE',
  ],
} as const;

export function refineStorage(env: z.infer<typeof storageSchema>, ctx: z.RefinementCtx): void {
  for (const key of REQUIRED_KEYS[env.STORAGE_DRIVER]) {
    if (!env[key]) {
      ctx.addIssue({
        code: 'custom',
        path: [key],
        message: `required when STORAGE_DRIVER=${env.STORAGE_DRIVER}`,
      });
    }
  }
}

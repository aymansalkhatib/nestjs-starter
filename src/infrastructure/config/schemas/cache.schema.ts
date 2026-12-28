import { z } from 'zod';

export enum CacheDriverName {
  NOOP = 'noop',
  REDIS = 'redis',
}

export const cacheSchema = z.object({
  // `noop` turns caching off and keeps rate-limit counters in memory. Use `redis`
  // as soon as more than one instance runs.
  CACHE_DRIVER: z.enum(CacheDriverName).default(CacheDriverName.NOOP),

  // redis://user:password@host:6379/0, or rediss:// for TLS.
  REDIS_URL: z.url({ protocol: /^rediss?$/ }).optional(),

  // Keeps the keys of different apps apart when they share one Redis.
  REDIS_KEY_PREFIX: z.string().min(1),
});

export function refineCache(env: z.infer<typeof cacheSchema>, ctx: z.RefinementCtx): void {
  if (env.CACHE_DRIVER === CacheDriverName.REDIS && !env.REDIS_URL) {
    ctx.addIssue({
      code: 'custom',
      path: ['REDIS_URL'],
      message: 'required when CACHE_DRIVER=redis',
    });
  }
}

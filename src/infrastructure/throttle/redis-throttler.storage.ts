import { OnApplicationShutdown } from '@nestjs/common';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import Redis from 'ioredis';

import { OptionalDependency } from '../redis';

type ThrottlerRecord = Awaited<ReturnType<ThrottlerStorage['increment']>>;

// Counts one hit atomically. Past the limit the key is blocked for `blockDuration`,
// and counting starts over when the block ends.
// Returns { hits, ms until the window resets, ms until the block ends }.
const COUNT_HIT = `
local blockedFor = redis.call('PTTL', KEYS[2])
if blockedFor > 0 then
  return { tonumber(ARGV[2]) + 1, blockedFor, blockedFor }
end

local hits = redis.call('INCR', KEYS[1])
if hits == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end

if hits > tonumber(ARGV[2]) then
  redis.call('DEL', KEYS[1])
  redis.call('SET', KEYS[2], 1, 'PX', ARGV[3])
  return { hits, tonumber(ARGV[3]), tonumber(ARGV[3]) }
end

return { hits, redis.call('PTTL', KEYS[1]), 0 }
`;

/**
 * Keeps the counters in Redis, so every instance of the app shares one budget per
 * client. While Redis is down each instance counts in memory: limits get looser,
 * but login and OTP routes are never left without one.
 */
export class RedisThrottlerStorage implements ThrottlerStorage, OnApplicationShutdown {
  private readonly backend = new OptionalDependency(RedisThrottlerStorage.name);
  private readonly inMemory = new ThrottlerStorageService();

  constructor(
    private readonly redis: Redis,
    private readonly keyPrefix: string,
  ) {}

  increment(...hit: Parameters<ThrottlerStorage['increment']>): Promise<ThrottlerRecord> {
    return this.backend.run(
      () => this.countInRedis(...hit),
      () => this.inMemory.increment(...hit),
    );
  }

  onApplicationShutdown(): void {
    this.inMemory.onApplicationShutdown();
  }

  private async countInRedis(
    ...[key, ttl, limit, blockDuration, throttlerName]: Parameters<ThrottlerStorage['increment']>
  ): Promise<ThrottlerRecord> {
    // The braces keep both keys in one slot on a Redis Cluster.
    const base = `${this.keyPrefix}:throttle:{${throttlerName}:${key}}`;
    const [hits, expiresInMs, blockedForMs] = (await this.redis.eval(
      COUNT_HIT,
      2,
      `${base}:hits`,
      `${base}:blocked`,
      ttl,
      limit,
      blockDuration,
    )) as [number, number, number];

    return {
      totalHits: hits,
      timeToExpire: Math.ceil(expiresInMs / 1000),
      isBlocked: blockedForMs > 0,
      timeToBlockExpire: Math.ceil(blockedForMs / 1000),
    };
  }
}

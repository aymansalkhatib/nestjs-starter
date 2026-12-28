import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import Redis from 'ioredis';

import { AppConfigService, CacheDriverName } from '../config';

/**
 * The one Redis connection of the app, shared by the cache and the rate limiter.
 *
 * Tuned to fail fast: while Redis is unreachable a command is rejected at once
 * instead of queueing, so callers can carry on without it.
 */
@Injectable()
export class RedisConnection implements OnApplicationShutdown {
  /** Null unless CACHE_DRIVER=redis. */
  readonly client: Redis | null;

  constructor(config: AppConfigService) {
    const url = config.get('REDIS_URL');
    const isEnabled = config.get('CACHE_DRIVER') === CacheDriverName.REDIS && url !== undefined;
    this.client = isEnabled ? this.connect(url) : null;
  }

  onApplicationShutdown(): void {
    this.client?.disconnect();
  }

  private connect(url: string): Redis {
    const client = new Redis(url, {
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      connectTimeout: 5_000,
      commandTimeout: 1_000,
      retryStrategy: (attempt) => Math.min(attempt * 200, 5_000),
    });
    // Each caller reports the outage itself; without a listener ioredis prints a
    // stack trace on every reconnection attempt.
    client.on('error', () => undefined);
    return client;
  }
}

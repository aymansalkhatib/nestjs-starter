import Redis from 'ioredis';

import { CacheDriver } from './cache.driver';

/** Values are stored as JSON: a Date comes back as a string, a class instance as a plain object. */
export class RedisCacheDriver extends CacheDriver {
  constructor(
    private readonly redis: Redis,
    private readonly keyPrefix: string,
  ) {
    super();
  }

  async get<T>(key: string): Promise<T | null> {
    const json = await this.redis.get(this.prefixed(key));
    return json === null ? null : (JSON.parse(json) as T);
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.redis.set(this.prefixed(key), JSON.stringify(value), 'EX', ttlSeconds);
  }

  async delete(key: string): Promise<void> {
    await this.redis.unlink(this.prefixed(key));
  }

  private prefixed(key: string): string {
    return `${this.keyPrefix}:${key}`;
  }
}

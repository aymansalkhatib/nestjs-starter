import { Injectable } from '@nestjs/common';

import { OptionalDependency } from '../redis';
import { CacheDriver } from './cache.driver';

/**
 * Cache used by feature code. A failing backend never fails a request: reads
 * become misses and writes are skipped until it is back.
 *
 * Cache plain data only, because the Redis driver stores JSON.
 */
@Injectable()
export class CacheService {
  private readonly backend = new OptionalDependency(CacheService.name);

  constructor(private readonly driver: CacheDriver) {}

  get<T>(key: string): Promise<T | null> {
    return this.backend.run<T | null>(
      () => this.driver.get<T>(key),
      () => null,
    );
  }

  set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    return this.backend.run(
      () => this.driver.set(key, value, ttlSeconds),
      () => undefined,
    );
  }

  delete(key: string): Promise<void> {
    return this.backend.run(
      () => this.driver.delete(key),
      () => undefined,
    );
  }

  /** Returns the cached value, or loads and caches it. A null result is never cached. */
  async getOrSet<T>(
    key: string,
    load: () => Promise<T | null>,
    ttlSeconds: number,
  ): Promise<T | null> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;

    const loaded = await load();
    if (loaded !== null) await this.set(key, loaded, ttlSeconds);
    return loaded;
  }
}

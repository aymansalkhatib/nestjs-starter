import { CacheDriver } from './cache.driver';

/** Used when CACHE_DRIVER=noop: stores nothing, so callers need no special case. */
export class NoopCacheDriver extends CacheDriver {
  get(): Promise<null> {
    return Promise.resolve(null);
  }

  set(): Promise<void> {
    return Promise.resolve();
  }

  delete(): Promise<void> {
    return Promise.resolve();
  }
}

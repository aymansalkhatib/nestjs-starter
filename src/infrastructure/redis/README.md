# Redis and cache

Optional. With `CACHE_DRIVER=noop` nothing is cached and rate limits are counted in memory, which is right for one
instance. With `CACHE_DRIVER=redis` and a `REDIS_URL`, every instance shares both.

**The app never depends on it.** Commands fail at once instead of queueing, and `OptionalDependency` replaces a failed
one: a cache read becomes a miss, and rate limits are counted in memory until Redis is back. An outage is logged once
when it starts and once when it ends.

```ts
constructor(private readonly cache: CacheService) {}

this.cache.getOrSet(`rates:${currency}`, () => this.loadRate(currency), 60);
```

Cache plain data only: values are stored as JSON, where a `Date` becomes text and a class loses its methods. After a
change, `delete` the key instead of waiting for it to expire.

# Rate limits

Every route has one budget per client IP. A decorator picks a stricter one:

| Budget | Variables | Routes |
| --- | --- | --- |
| default | `THROTTLE_TTL_SECONDS`, `THROTTLE_LIMIT` | all the others |
| `@AuthThrottle()` | `AUTH_THROTTLE_*` | sign-in, codes, change of password |
| `@UploadThrottle()` | `UPLOAD_THROTTLE_*` | uploads |

Past the limit the client gets `429` until the window ends, with `Retry-After` in seconds. `@SkipThrottle()` turns the default budget off: probes and
local files use it.

The IP is `request.ip`. Behind a proxy, set `TRUST_PROXY` to the number of proxies. Too low, and every client shares the
budget of the proxy. Too high, and a client can invent an address with `X-Forwarded-For`.

Refreshing a session keeps the default budget: a refresh token cannot be guessed, and the phones of a mobile network
often share one address.

Counters live in memory, or in Redis with `CACHE_DRIVER=redis`: see [redis](../redis/README.md).

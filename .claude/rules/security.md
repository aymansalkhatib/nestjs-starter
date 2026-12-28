# Security (always applies)

- **Secrets** live in environment variables: never in code, a committed env file, a log or a
  response. The committed values contain `change_me`, and production refuses to start with one.
- **Closed by default**: a route without a decorator needs a token. `@Public()` is a decision:
  use it for sign-in, public lookups and probes only.
- **Own data**: a user route takes the id from `@CurrentUser('id')`, never from the path or the
  body. A record of another user answers 404, not 403.
- **Tokens**: `SessionService` is the only code that issues them, so disabled accounts are turned
  away in one place. After a change of password, or of what an account may do, call
  `principals.invalidate` and `closeAll`. Access tokens already out stop at once through
  `isActive` or `tokensValidFrom` of the `AuthPrincipal`.
- **Passwords** go through `PasswordService` and are stored in `passwordHash`, which no query
  reads unless it asks. Codes and tokens are stored as hashes.
- **Attempts**: anything that can be guessed (password, code, signed link) has a rate limit,
  counts atomically, and is compared with `isEqualConstantTime`. Errors do not tell whether an
  account exists.
- **Input** is checked by a DTO, unknown fields are refused, and SQL takes parameters only.
- **Files** go through `StorageService`: it checks the real content and never uses the name or
  type the client sent. Personal documents are `Visibility.PRIVATE`.
- **Logs** hold ids and codes, never passwords, tokens, one-time codes, whole phone numbers or
  whole bodies. An error is logged once, by whoever handles it.
- **Production**: `NODE_ENV` is always set and never guessed, exact `CORS_ORIGINS`, `TRUST_PROXY` equal to the number of proxies (rate limits
  need the real IP), `DB_SSL=true` unless the network is private.
- **Dependencies**: add one only when it earns its place. `npm audit --omit=dev` stays clean.
- Never weaken a check, a lint rule or a test to get green: fix the code, or ask.

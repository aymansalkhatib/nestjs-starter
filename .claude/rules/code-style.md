---
paths:
  - "src/**"
  - "test/**"
  - "tools/**"
---
# Code style

Prettier formats, ESLint checks. This file covers what tools cannot judge.

## Comments

Default to none: a better name beats a comment. Write one only for a **why** the code cannot
show: a constraint from outside, a rejected alternative, a race, behavior that surprises.

```ts
// RESTRICT (not CASCADE): deleting a city must not silently delete its areas.
```

- `/** */` on what other files use (services, decorators, utils) when the name leaves a question
  open: one or two sentences, plus an example for a format or a tricky rule.
- Present tense, short sentences, no history, no ticket numbers, no section banners. A service
  with three groups or more may use `// ---------- Lookup ----------`.
- `// TODO(<scope>): <action>` only. Never commented-out code.

## Code

- Names say what, not how. Booleans read as questions (`isActive`, `hasNextPage`). Units go in the
  name (`ttlSeconds`, `delayMs`). No abbreviations beyond `id`, `url`, `dto`.
- Return early instead of nesting. One level of abstraction per function.
- Extract on the second real duplication, not before. No parameter, option or branch for a case
  that does not exist.
- `interface` for the shape of data, `type` for unions and derived types, no `I` prefix. String
  enums with `UPPER_SNAKE` members and `snake_case` values.
- `null` for "known to be empty" (columns, results), `undefined` for "not given".
- No `any`, and no `as` to silence the compiler. `!` only where the line above proves it.
- `Logger` in filters, scheduled jobs, soft failures of an outside service, and security events.
  Nowhere else, and never `console.log` [lint].

## Imports [lint]

Packages, then `core → domain → infrastructure → modules → shared → test-utils`, then relative ones.
`npm run lint:fix` sorts them. Import a file, not a folder, except `infrastructure/<name>`,
whose `index.ts` is its public API.

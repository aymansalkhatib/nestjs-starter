<div align="center">

# NestJS Starter

**A production-ready [NestJS](https://nestjs.com) 12 + PostgreSQL base project for secure REST APIs.**

Sessions with refresh-token rotation, roles, Arabic and English, file storage, phone sign-in, push
notifications, rate limiting, validated configuration and reviewed migrations, with one response shape
and one error format across the whole API.

[![CI](https://github.com/aymansalkhatib/nestjs-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/aymansalkhatib/nestjs-starter/actions/workflows/ci.yml)
[![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![TypeORM](https://img.shields.io/badge/TypeORM-1-FE0803)](https://typeorm.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Node](https://img.shields.io/badge/Node-%3E%3D24-339933?logo=node.js&logoColor=white)](https://nodejs.org)

</div>

The feature modules (admins, users, cities, areas) are small samples that show the conventions. Keep the
ones you need and replace the rest: [Start your project](#start-your-project).

## Contents

- [Quick start](#quick-start)
- [What is inside](#what-is-inside)
- [API](#api)
- [Project structure](#project-structure)
- [Configuration](#configuration)
- [Database](#database)
- [Translations](#translations)
- [Testing](#testing)
- [Deployment](#deployment)
- [Working with Claude Code](#working-with-claude-code)
- [Start your project](#start-your-project)
- [Scripts](#scripts)

## Quick start

You need Node.js 24.15 or later and Docker.

```bash
npm install
docker compose up -d     # PostgreSQL and Redis
npm run seed:dev         # sample cities, areas, users, and the first admin
npm run start:dev        # http://localhost:3000
```

Sign in as the admin:

```bash
curl -X POST http://localhost:3000/api/v1/auth/admin/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"Admin@12345"}'
```

Send the `accessToken` you get back as `Authorization: Bearer <token>`, for example to
`GET /api/v1/admin/me`.

Users sign in with a code sent to their phone. In development the code is always `000000` and is written
to the log instead of being sent:

```bash
curl -X POST http://localhost:3000/api/v1/auth/user/otp/request \
  -H 'Content-Type: application/json' -d '{"phone":"0936000001"}'

curl -X POST http://localhost:3000/api/v1/auth/user/otp/verify \
  -H 'Content-Type: application/json' -d '{"phone":"0936000001","code":"000000"}'
```

For the other requests, import
[`postman/nestjs-starter.postman_collection.json`](postman/nestjs-starter.postman_collection.json) and set
`base_url`. Signing in saves the tokens for you.

## What is inside

- **Sessions.** Short access tokens (JWT) and refresh tokens that change on every use, stored as hashes. A
  copied one closes its session, a lost answer on a weak network does not, and a change of password signs
  every device out at once.
- **Roles.** Every route needs a token unless it is marked `@Public()`, and `@Protected(Role.ADMIN)` limits
  it further. Disabling an account applies to its next request.
- **Sign-in by password or phone.** Admins use a password, users a one-time code, with limits per code, per
  phone and per IP that hold under parallel requests.
- **One API contract.** The same response and error shape everywhere, asserted by the end-to-end tests.
- **Arabic and English.** Error messages, validation messages and field labels, with keys the compiler
  checks.
- **File storage.** Local disk or [Supabase](https://supabase.com), public or behind signed links. Files are
  checked by content, and photos are turned upright and shrunk.
- **Push notifications** through Firebase, and a disabled stand-in when it is not configured.
- **Safe defaults.** Strict browser headers, answers no cache stores, unknown fields refused, bounded bodies and
  uploads, logs without personal data.
- **Rate limits and cache**, shared through Redis or kept in memory. The API keeps working while Redis is
  down.
- **Configuration checked at startup.** The app does not start with a missing or malformed variable, nor with
  a placeholder secret in production.
- **Migrations** generated from the entities and checked against them in CI.
- **Conventions enforced by tools**: strict TypeScript, type-aware ESLint, layer boundaries, formatting.

## API

Routes are under `/api/v1`. The probes (`/healthz`, `/healthz/ready`) and the files of the local storage
(`/storage/...`) are outside it.

| Area | Routes | Access |
| --- | --- | --- |
| Admin sign-in | `POST /auth/admin/login` | public |
| User sign-in | `POST /auth/user/otp/request`, `POST /auth/user/otp/verify` | public |
| Sessions | `POST /auth/refresh`, `POST /auth/logout` | refresh token |
| Own account | `GET`, `PATCH /admin/me`, `POST /admin/me/photo` | admin |
| Own account | `GET`, `PATCH /user/me`, `POST /user/me/photo`, `POST /user/me/complete-profile` | user |
| Users | `GET`, `POST /admin/users`, `GET /admin/users/:id`, `PATCH /admin/users/:id/activate`, `.../deactivate` | admin |
| Cities, areas | `GET /cities`, `GET /cities/:id` (the same for `/areas`) | public |
| Cities, areas | `POST /admin/cities`, `PATCH`, `DELETE /admin/cities/:id` (the same for `/admin/areas`) | admin |

### Responses

Every successful response has its content in `data`. A list with pages adds `pagination`. A deletion answers
`204` with no body.

```json
{
  "data": [{ "id": 1, "cityId": 1, "nameEn": "Old Damascus", "nameAr": "دمشق القديمة" }],
  "pagination": {
    "total": 210, "page": 1, "limit": 10, "totalPages": 21,
    "nextPage": 2, "prevPage": null, "hasNextPage": true, "hasPrevPage": false
  }
}
```

### Errors

Every error, whatever raised it and at any address, has the same four fields:

```json
{
  "statusCode": 400,
  "error": "VALIDATION_FAILED",
  "message": "Username is required.",
  "errors": [{ "field": "username", "message": "Username is required." }]
}
```

- `error` is a stable code for your program: `CITY_NOT_FOUND`, `OTP_INVALID_CODE`, `TOO_MANY_REQUESTS`.
- `message` is one sentence to show to the user, in their language.
- `errors` names the invalid fields. It is empty for any other error.

The code and the message both come from one translation key: `city.errors.not_found` is `CITY_NOT_FOUND`. The
files in [`translations/en`](src/infrastructure/i18n/translations/en) are therefore the full list. In
development, errors also carry a `context` with the stack; send `x-developer-mode: false` to leave it out.

### Request headers

| Header | Effect |
| --- | --- |
| `Authorization: Bearer <token>` | signs the request in |
| `X-Lang: ar` | language of the messages. Without it, `Accept-Language` decides, then English |
| `X-Case-Format: snake` | snake_case instead of camelCase, in the request and the response |
| `X-Request-Id: <uuid>` | appears in the logs and comes back in the response. Created when missing |

A `429` carries `Retry-After`, in seconds. A refresh whose answer was lost can be
sent again for a minute.

## Project structure

```text
src/
├── main.ts, app.module.ts
├── bootstrap/          what the HTTP server needs before it listens
├── core/               the request pipeline: sign-in, validation, errors, pagination
├── domain/             types several modules share
├── infrastructure/     one folder per outside concern: database, storage, i18n, ...
├── modules/            the features. Each owns its routes, rules and tables
├── database/           migrations
├── scripts/            the seeder
└── shared/             pure functions
test/                   end-to-end tests
tools/                  scripts behind the i18n, Postman and migration commands
```

```mermaid
flowchart LR
    modules --> core & infrastructure
    core --> infrastructure
    modules & core & infrastructure --> domain & shared
```

ESLint rejects an import against these arrows, and a module that reaches into the repository of another. More
about each part:
[core](src/core/README.md),
[config](src/infrastructure/config/README.md),
[database](src/infrastructure/database/README.md),
[i18n](src/infrastructure/i18n/README.md),
[notifications](src/infrastructure/notifications/README.md),
[otp-sender](src/infrastructure/otp-sender/README.md),
[redis and cache](src/infrastructure/redis/README.md),
[storage](src/infrastructure/storage/README.md),
[throttle](src/infrastructure/throttle/README.md).

## Configuration

`env/.env.development` and `env/.env.test` are committed and hold no secrets. To change a value on your machine
only, create `env/.env.development.local`, which git ignores. In production, set the variables on the platform,
or copy `env/.env.production.example` to `env/.env.production`. The npm scripts and the Docker image set
`NODE_ENV`; the app does not start without it.

These need a decision for every deployment:

| Variable | Meaning |
| --- | --- |
| `APP_URL` | public address of the API, used in the links it returns |
| `CORS_ORIGINS` | the web apps allowed to call it. `*` is refused in production |
| `TRUST_PROXY` | number of proxies in front, `0` for none. Rate limits need the real address of the client |
| `DB_SSL` | `true` unless the database is on a private network |
| `JWT_ACCESS_SECRET` | `openssl rand -base64 48` |
| `PHONE_DEFAULT_REGION` | country of numbers written without a code: `SY`, `SA`, ... |
| `STORAGE_DRIVER` | `supabase`, or `local` with a persistent volume |
| `CACHE_DRIVER` | `redis` as soon as two instances run |

## Database

The schema changes through migrations only, in every environment. The app applies pending ones when it starts.

```bash
# after changing an entity
npm run migration:generate -- AddOrders
```

Read the generated SQL, restart the app, and commit both files. `npm run migration:check` fails when the entities
and the migrations disagree; CI runs it.

With several instances, run `npm run migration:run:prod` once per release, before starting them.

```bash
npm run seed:dev     # empties the sample tables, then fills them. Development only
npm run seed:prod    # adds the cities, the areas and the first admin. Safe to repeat
npm run db:reset     # drops the development schema and starts over
```

## Translations

Edit the files in `src/infrastructure/i18n/translations/{ar,en}/`, then run `npm run i18n:sync`. It stops when a
language misses a key or a `{placeholder}`, and otherwise updates the keys the compiler checks.

## Testing

```bash
npm run check        # formatting, lint, types, translations, Postman, unit tests
npm run test:cov     # unit tests with the coverage limits CI enforces
npm run test:e2e     # the real app, against the services of `docker compose up -d`
```

The end-to-end tests start from an empty schema on every run. They cover each endpoint, each refusal, requests that
race each other, uploads, and the API with Redis up and down.

## Deployment

```bash
docker build -t my-api .
docker run -p 3000:3000 --env-file env/.env.production my-api
```

The image runs as a non-root user, applies pending migrations on boot, and reports its health on `/healthz`.
With `STORAGE_DRIVER=local`, mount a volume at `/app/uploads`. Logs are JSON, one object per line.

Point the liveness probe at `/healthz` and the readiness probe at `/healthz/ready`.

## Working with Claude Code

[CLAUDE.md](CLAUDE.md) is the map of the project. The rules in [`.claude/rules/`](.claude/rules) load by
themselves next to the files they are about, and the skills cover the recurring work:

| Skill | Does |
| --- | --- |
| `/start-project` | turns this starter into your project |
| `/init-feature-module` | builds a module, from the table to the tests |
| `/add-endpoint`, `/add-entity`, `/add-i18n-keys` | extend a module |
| `/generate-postman-collection` | documents its endpoints |
| `/circular-deps` | untangles modules that import each other |
| `/review` | checks the changes against the rules |
| `/upgrade-deps` | upgrades the packages step by step |

## Start your project

With Claude Code, run `/start-project my-api`. By hand:

1. Search for `TODO(per-project)` and `nestjs-starter`: names, database schema, token issuer, phone country.
2. Remove the sample modules you do not need, then delete `src/database/migrations/*` and run
   `npm run migration:generate -- Init`.
3. Connect a real sender for the sign-in codes:
   [otp-sender](src/infrastructure/otp-sender/README.md). Until then, production refuses to send them.

## Scripts

| Script | Does |
| --- | --- |
| `npm run start:dev` / `start:debug` | watch mode, with or without the debugger |
| `npm run build` / `start` | compile / run the compiled app in production mode |
| `npm run check` | everything CI checks without a database |
| `npm run format` / `lint:fix` | fix formatting / lint |
| `npm run test` / `test:watch` / `test:cov` / `test:e2e` / `test:tools` | the tests |
| `npm run migration:generate -- <Name>` | write a migration from the changed entities |
| `npm run migration:create -- src/database/migrations/<Name>` | write an empty migration |
| `npm run migration:run` / `revert` / `show` / `check` | apply / undo the last / list / compare |
| `npm run seed:dev` / `seed:prod` / `db:reset` | see [Database](#database) |
| `npm run i18n:sync` / `postman:sync` | regenerate the translation keys / the Postman collection |

## License

UNLICENSED: see [package.json](package.json). By Ayman Al-Khatib.

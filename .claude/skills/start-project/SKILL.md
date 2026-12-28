---
name: start-project
description: Turns this NestJS starter into a new project in one pass - names, environment, the sample modules to keep or remove, the OTP channel, a fresh first migration, and a verified build.
argument-hint: "<project-name> [what it does]"
disable-model-invocation: true
---

# Start a project: $ARGUMENTS

## 1. Interview (one message, then wait)

- Name (kebab-case), one-sentence description, author.
- Postgres schema, JWT issuer and audience, Redis prefix. Suggest them from the name.
- Country for phone numbers written without a code (`PHONE_DEFAULT_REGION`, two letters).
- Languages: Arabic and English, or others.
- Which samples to keep: `cities` and `areas` (lookups), `users` with `otps` (phone sign-in). `admins`
  and `sessions` stay unless the project has no staff accounts.
- How codes reach the phone: WhatsApp Cloud API, an SMS gateway, or decide later.
- Files: Supabase, or the local disk with a volume.

## 2. Names

`grep -rn "TODO(per-project)\|nestjs-starter\|nestjs_starter" . --exclude-dir=node_modules --exclude-dir=.git`
lists every place: `package.json`, `env/`, `CLAUDE.md`, `README.md`, `tools/postman-sync.mts` (and the
file it writes), the skills. Give the Postman collection a new `_postman_id`. Run `npm install` to
update the lockfile.

- `env/.env.test`: change the schema only, and keep its `_test` ending. The tests rely on its other
  values, the country included.
- `env/.env.production.example`: fill in the issuer and the audience, which are not secrets. Secrets
  stay `CHANGE_ME`: the app refuses to start with one.
- Files on the local disk: set `STORAGE_DRIVER=local`, `STORAGE_LOCAL_PATH=./uploads` and
  `STORAGE_LOCAL_SIGNING_SECRET=CHANGE_ME_WITH_OPENSSL_RAND_BASE64_48` there, give the secret a real
  value in `productionEnv()` of `load-environment.spec.ts`, and tell the user to mount a volume at
  `/app/uploads`.

## 3. Remove the samples that go

In this order. The compiler and the tests point at anything forgotten.

`cities` and `areas`:

1. In `users`: `cityId`, `city` and `CitiesModule` (entity, DTOs, service, response, module, seeder,
   spec, Postman collection). `grep -rniE "cit(y|ies)|areas?\b" src test` finds the rest.
2. `src/modules/{areas,cities}/`, their lines in `src/app.module.ts` and `src/scripts/seed/seed.script.ts`
   (seeders and `RESET_TABLES`), and `seedCities` in `test/support/test-app.ts`.
3. `translations/{ar,en}/{area,city}.json`, and the labels in `field.json` that no DTO uses any more.
4. `test/cities-areas.e2e-spec.ts`, and `cityId` in the payloads of the other suites.

`users` and `otps`: also `infrastructure/otp-sender`, `Role.USER`, the `OTP_*` variables, and
`test/{user-auth,admin-users}.e2e-spec.ts`. `test/api-contract.e2e-spec.ts` uses users for its page, its
conflict and its second role: point those cases at the first module of the project.

Then the documents: the module graph in `.claude/rules/architecture.md`, and the reference modules in
`CLAUDE.md`, `/init-feature-module` and `/add-entity`. Examples in the rules may keep a sample that is
gone, but no path to it: `grep -rnE "modules/(areas|cities|users)" .claude CLAUDE.md`.

## 4. First migration

Nothing has run in production yet, so start clean:

1. `docker compose up -d`. If the schema has tables already, `npm run typeorm -- schema:drop`, or the
   new migration will hold only the difference.
2. If `users` stays, copy the `pg_trgm` block that ends `up()` in `src/database/migrations/*-Init.ts`, and
   its line in `down()`: no tool writes them. Then delete the file.
3. `npm run migration:generate -- Init`, and paste the block back at the same places.
4. `npm run migration:check`.

## 5. OTP channel

Extend `OtpSender` in `src/infrastructure/otp-sender/`, bind it in `otp-sender.module.ts`, and add its
credentials to a schema in `src/infrastructure/config/schemas/`. Until then `LogOtpSender` writes the
codes to the log, and refuses in production.

## 6. Verify and hand over

`npm run check`, `npm run migration:check`, `npm run test:e2e`, `docker build .`

Rewrite `README.md` for the project. Keep the sections that stay true (Quick start, API, Project
structure, Configuration, Database, Translations, Testing, Deployment, Scripts) and correct their
examples. Replace the introduction and "What is inside" with what the project does and its modules.
Drop "Start your project" and the badges of the starter.

Report what was removed, what was configured, what waits for the user (secrets for
`env/.env.production`, the OTP channel, the license), and suggest the first `/init-feature-module`.

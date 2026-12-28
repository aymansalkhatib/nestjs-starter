---
name: upgrade-deps
description: Upgrades the packages of this NestJS starter one step at a time, keeping the checks green, and reports what is blocked and why.
argument-hint: "[package names | all]"
disable-model-invocation: true
---

# Upgrade: $ARGUMENTS

Work on a branch, one logical upgrade per commit. `npm run check` and `npm run test:e2e` pass before the
first step and after each one.

1. `npm outdated` and `npm audit --omit=dev`. Split the list into minor versions and major ones.
2. Minor versions together: `npm update`, then the checks.
3. Majors one family at a time, reading the migration guide first:
   - **NestJS**: every `@nestjs/*` package together, with `npx nest upgrade --dry-run` first.
     `nestjs-i18n` must accept the new version.
   - **TypeORM**: with `@nestjs/typeorm`. Run `npm run migration:check` afterwards: a change of naming
     or defaults shows up there as a difference.
   - **TypeScript**: `ts-jest` and `typescript-eslint` limit the version. Check their peer range.
   - **Node**: `engines`, `.nvmrc`, `Dockerfile`, `@types/node` (the lowest supported major) and
     `.github/workflows/ci.yml` move together. Even majors only.
4. A package that another one holds back stays where it is. Write down which, and do not force it
   with `overrides`.
5. `docker build .` when Node, `sharp` or the lockfile changed.

Report the versions before and after, the breaking changes handled with their files, and what is
still blocked.

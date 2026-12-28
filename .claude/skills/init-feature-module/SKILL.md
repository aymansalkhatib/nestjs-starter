---
name: init-feature-module
description: Builds a complete feature module in this NestJS starter - entity, migration, repository, service, controllers per audience, DTOs, translations, Postman collection and tests. Use when asked for a new module, resource or business area such as orders, invoices or bookings.
argument-hint: "<name> [fields and rules in plain words]"
---

# New module: $ARGUMENTS

## 1. Settle the shape

Work out the list below from the request. Ask once, in one message, only for what changes the
result and cannot be inferred. State the rest as assumptions.

- Name: singular entity (`Order`), plural folder and table (`orders`).
- Fields: type, required or not, unique, enum values. Relations: which module, and what happens to
  this record when the parent is deleted (`RESTRICT` by default).
- Who does what: admin, user (own records only?), public.
- Rules: what is refused, and with which reason. Each one becomes an error code.
- Steps, when a record has a status: which change is allowed from where, and by whom.

If `src/modules/<plural>/` exists, stop: use `/add-endpoint` or `/add-entity`.

## 2. Read the reference

Read every file of `src/modules/areas/` (a foreign key, filters, a page, admin CRUD), or of the
closest module if the project removed it. For accounts, read `src/modules/users/` too. Mirror their
structure, not their domain.

The patterns no sample shows are in the rules: own records in `architecture.md`, child records and
changes of status in `database.md`, lists of objects in `api.md`.

## 3. Build, inside out

1. `entities/<name>.entity.ts`, and `enums/` when a field needs one.
2. `repositories/<name>.repository.ts`: only the queries this module uses.
3. `src/infrastructure/i18n/translations/{ar,en}/<name>.json` with one `errors.<reason>` per rule,
   and labels for the new fields in `field.json`. Run `npm run i18n:sync`.
4. `dto/`: `create-`, `update-`, `list-...-query`, `...-response`, `<verb>-<name>` for the input of an
   action.
5. `services/<name>.service.ts`: the rules, each throwing its `AppException`.
6. `controllers/`: one per audience.
7. `<plural>.module.ts`, then one line in the feature list of `src/app.module.ts`, in alphabetical
   order.
8. `npm run migration:generate -- Create<Plural>`, then read the SQL it wrote.
9. A seeder, only when the project cannot run without the data or the user wants samples.

## 4. Prove it

- `services/<name>.service.spec.ts`: every rule, by its code.
- `test/<plural>.e2e-spec.ts`: the life of a record, each refusal, another role, for owned records
  another user, and for a step that happens once, parallel requests (`meetAt`).
- The Postman collection: follow `/generate-postman-collection <plural>`.

## 5. Done

```
npm run check
npm run migration:check
npm run test:e2e
```

Report the endpoints with their audience, the error codes, the migration, and every assumption
still open.

# Database

TypeORM 1 on PostgreSQL. How to write entities, repositories and migrations is in
[`.claude/rules/database.md`](../../../.claude/rules/database.md). This page explains the setup.

- **`data-source-options.ts`**: one set of options for the app and for the TypeORM CLI.
- **`snake-naming.strategy.ts`**: derives the name of every column, key and index. Entities never spell one out, and
  migrations stay readable.
- **`database-provisioning.ts`**: creates the schema when it is missing, and the database too outside production.
- **`update-by-id.util.ts`**: writes the changed columns only, so parallel requests do not undo each other.
- **`database.logger.ts`**: sends migrations and slow queries (over a second) to the log of the app, without the values
  of the query.
- **`postgres-error.util.ts`**: the error codes the app reacts to.
- **`data-source.ts`**: what the `npm run migration:*` commands load.

## One schema per project

All tables live in `DB_SCHEMA`, so several projects can share one database. Each connection puts that schema first in
its `search_path`, and `tools/migration.mts` removes the schema name TypeORM writes into generated SQL. A migration
therefore runs unchanged in development, tests and production, whatever the schema is called.

`search_path` is sent when the connection opens. A pooler in transaction mode, such as PgBouncer or port 6543 of
Supabase, may refuse it: use a direct connection or session mode.

## Why `synchronize` is off, even in development

It would change the database as soon as an entity changes. `migration:generate` compares the two, so it would find
nothing to write, and the difference would first show up in production.

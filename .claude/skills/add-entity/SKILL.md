---
name: add-entity
description: Adds a table to an existing module of this NestJS starter - TypeORM entity, repository, module registration and a reviewed migration. Use when asked to add an entity, a table or a relation, or to store something new in a module. For a new business area use init-feature-module.
argument-hint: "<module> <EntityName> [fields]"
---

# New entity: $ARGUMENTS

## 1. Decide

- It belongs to this module only if it means nothing without the module's main entity (order items in
  `orders`). Otherwise it is a module of its own: `/init-feature-module`.
- For every relation: `RESTRICT`, or `CASCADE` when the child dies with its parent.
- What must be unique, and in which scope. Whether records are deleted or disabled (`isActive`).

## 2. Write

1. `entities/<name>.entity.ts`, following `.claude/rules/database.md`. Closest example:
   `src/modules/areas/entities/area.entity.ts`.
2. `repositories/<name>.repository.ts` with the queries needed now. A child that is always saved and
   read with its parent has none: the parent's repository does it.
3. Register both in the module: the entity in `TypeOrmModule.forFeature([...])`, the repository in
   `providers`.
4. Use the repository from a service of the same module. It is never exported.

## 3. Migrate

`npm run migration:generate -- Add<Name>`, then check the SQL:

- [ ] Only the intended tables and columns change. No unexpected `DROP`.
- [ ] `ON DELETE` is what you decided, and every foreign key has an index.
- [ ] Uniqueness is a constraint named `uq_...`.
- [ ] A `NOT NULL` column added to a table with rows has a default.

`npm run migration:check` must then report no difference.

## 4. Done

`npm run check` and `npm run test:e2e` pass. Report the table, its constraints and the migration file.

---
paths:
  - "src/database/**"
  - "src/infrastructure/database/**"
  - "src/modules/*/entities/**"
  - "src/modules/*/repositories/**"
  - "src/modules/*/seeders/**"
  - "src/scripts/seed/**"
---
# Database

## Entities

```ts
@Entity('areas')
@Unique(['cityId', 'nameEn'])
export class AreaEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'int' })
  cityId: number;

  @ManyToOne(() => CityEntity, { onDelete: 'RESTRICT' })
  @JoinColumn()
  city?: CityEntity;
}
```

- Never write a column, key or index name: `SnakeNamingStrategy` derives them (`city_id`,
  `fk_areas_city_id`, `uq_areas_city_id_name_en`, `idx_areas_city_id`).
- Always write the column `type`. `timestamptz` for a moment; `date`, typed `string`, for
  a day; `varchar` with a length; `enum` with `enumName: '<name>_enum'`.
- A foreign key is the id column plus the relation. `onDelete: 'RESTRICT'` unless the child
  means nothing without its parent (`CASCADE`). `@Index()` on every foreign key.
- Uniqueness is a constraint (`unique: true`, `@Unique`), not only a check in the service.
- A child that means nothing alone (order items) is saved and read with its parent:
  `@OneToMany(() => OrderItemEntity, (item) => item.order, { cascade: ['insert'] })` there,
  `@ManyToOne(() => OrderEntity, (order) => order.items, { onDelete: 'CASCADE' })` here. It has
  no repository of its own.
- `@PrimaryGeneratedColumn('uuid')` when the id must not be guessed or counted.
- Accounts extend `BaseAccountEntity`, or `BasePasswordAccountEntity` with a password.
  Others with history add `@CreateDateColumn` and `@UpdateDateColumn`, both `timestamptz`.
- Disable a record with `isActive` instead of deleting it when others refer to it.

## Repositories

- One per entity, wrapping `Repository<T>` without exposing it.
- `update(id, changes)` goes through `updateById`, which writes those columns only, and the
  service reads the row again with `findByIdOrFail`. Never load an entity, change it and
  `save()` it: that writes back whatever a parallel request has changed since.
- `findOneBy` and `existsBy` for simple lookups. A query builder for filters and joins, with
  property names (`area.cityId`), never column names or string concatenation.
- Pages: `paginate(query, dto)`, always with `orderBy`.
- Search: `ILIKE :pattern` with `containsPattern(term)`, which escapes `%` and `_`.
- A transaction stays inside the repository: `this.repo.manager.transaction(...)`.

## Changes that can race

Two requests can read the same row before either writes. A step that must happen once is one
conditional `update` whose `affected` tells who won (`OtpRepository.consume`), or a unique
constraint (`OtpRepository.replaceLive`). A change of status works like this:

```ts
// repository
async changeStatus(id: number, from: OrderStatus, to: OrderStatus): Promise<boolean> {
  const { affected } = await this.repo.update({ id, status: from }, { status: to });
  return affected === 1;
}

// service
async confirm(id: number): Promise<OrderEntity> {
  await this.findByIdOrFail(id);
  if (!(await this.orderRepository.changeStatus(id, OrderStatus.PENDING, OrderStatus.CONFIRMED))) {
    throw AppException.conflict('order.errors.not_pending');
  }
  return this.findByIdOrFail(id);
}
```

Prove it with `meetAt` in an end-to-end test: see the testing rule.

## Migrations

1. Change the entity.
2. `npm run migration:generate -- AddOrders`. It applies what is pending, compares, and
   writes SQL that runs under any schema name.
3. Read the SQL. A `DROP` you did not ask for means a renamed column: write
   `RENAME COLUMN` by hand instead.
4. Restart the app, or `npm run migration:run`. `npm run migration:check` must pass.

- Never edit a migration that ran on a shared database. Add another one.
- What TypeORM cannot describe (an index on an expression) goes into the migration by hand,
  plus `@Index('<name>', { synchronize: false })` on the entity: see `idx_users_search_trgm`.
- A new `NOT NULL` column on a table with rows needs a default, or three steps: add it as
  nullable, fill it, then set `NOT NULL`.

## Seeders

`src/modules/<plural>/seeders/<name>.seeder.ts` exports `seed<Plural>(app)`. It can run again
without duplicates (`upsert`), and is listed in `src/scripts/seed/seed.script.ts` after the
seeders it depends on: `SEEDERS` for data production needs, `SAMPLE_SEEDERS` for examples.

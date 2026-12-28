---
paths:
  - "src/**"
---
# Architecture

## Where code goes

| Code | Place |
|---|---|
| A business capability (orders, invoices) | `src/modules/<plural>/` |
| Something every request goes through | `src/core/` |
| An outside service, or a library behind our own API | `src/infrastructure/<name>/` |
| A type or base class several modules share | `src/domain/` |
| A pure function without NestJS | `src/shared/utils/` |

## Dependency rule [lint]

- `modules/` may import everything below it. `core/` and `infrastructure/` never import
  `modules/`. `domain/` and `shared/` import neither.
- A module reaches another one **through its service**, never its repository. Importing
  its entity is fine for a foreign key.
- Modules form a graph without cycles: `areas → cities`, `users → cities, otps, sessions`,
  `admins → sessions`. No `forwardRef`: see `/circular-deps`.
- Inside a module, imports are relative. Across folders, they use the aliases `core/`,
  `domain/`, `infrastructure/`, `modules/`, `shared/`.

## What each layer does

| Layer | Does | Never |
|---|---|---|
| Controller | route, guards, DTO in, one service call, response DTO out | logic, `@Req()`, `try/catch` |
| Service | rules, order of steps, `AppException` | SQL, query builders, HTTP objects |
| Repository | every query of its entity | rules, exceptions, other entities |

- Services take ids and DTOs (`update(id, dto)`), never the request or the principal.
- A service past ~200 lines splits by responsibility: `UserService` (profile, admin) and
  `UserAuthService` (sign-in).
- Export a service from its module only when another module uses it.

## Method names

| Meaning | Service | Repository | Controller |
|---|---|---|---|
| one or an exception | `findByIdOrFail` | | `findOne` |
| one or null | | `findById`, `findBy<X>` | |
| all | `findAll` | `findAll` | `findAll` |
| one page | `findPage` | `findPage` | `findAll` |
| exists | `assertExists` (throws) | `existsBy<X>` (boolean) | |
| write | `create`, `update`, `delete` | `create`, `update`, `deleteById` | `create`, `update`, `remove` |
| an action | its verb: `deactivate` | | its verb: `deactivate` |
| own account | | | `findMe`, `updateMe` |
| own record, user side | `findOwnByIdOrFail(userId, id)`, `cancelOwn(userId, id)` | | `findOne`, `cancel` |
| own records, one page | `findPageByUser(userId, query)` | `findPageByUser` | `findAll` |

A private check that throws starts with `assert`: `assertNamesFree`. The admin side keeps the
plain names (`cancel(id)`), the user side adds `Own`:

```ts
/** An order of another user is reported as missing. */
async findOwnByIdOrFail(userId: number, id: number): Promise<OrderEntity> {
  const order = await this.findByIdOrFail(id);
  if (order.userId !== userId) throw AppException.notFound('order.errors.not_found');
  return order;
}
```

## Swappable parts

An outside service that changes between projects or environments is an **abstract class**.
It is the type and the injection token at once: `StorageProvider`, `CacheDriver`,
`OtpSender`, `PushNotificationService`. Its module binds the implementation, and feature
code injects the abstract class. No interface with a `Symbol` token, and no abstraction
for something that has one implementation.

## Never

- An abstraction, option or field that nothing uses yet.
- An entity as a response, or a cached entity: cache plain data (`AuthPrincipal`).
- A failing cache or push that fails the request: see `OptionalDependency`.

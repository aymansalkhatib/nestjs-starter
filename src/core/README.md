# Core

What every request goes through. Nothing here knows about a feature.

```text
request → requestId → language → body parser → camelCaseRequest        bootstrap/configure-requests.ts
        → AppThrottlerGuard → JwtAuthGuard → pipes (DTO validation)
        → controller → service → repository
        → ClassSerializer → SnakeCase → Transform ({ data })           → response
        ↘ any error: GlobalExceptionFilter ({ statusCode, error, message, errors })
```

## Who is calling

`JwtAuthGuard` is global. It verifies the token, checks the role against `@Protected(...)`, loads the account
through `AuthPrincipalService`, and attaches it to the request:

```ts
@Get()
findMe(@CurrentUser('id') id: number) {}
```

An `AuthPrincipal` holds the id, the role, and whether the account is active and its profile complete. It is plain
data, cached for a minute, so it stays the same object whether it came from Redis or from the database. Read
anything else from the module's service.

A module that owns accounts registers itself, so `core/` never imports it:

```ts
onModuleInit() {
  this.principals.register(Role.USER, this); // implements findPrincipalById(id)
}
```

After changing what a principal holds, call `principals.invalidate(role, id)`. After changing credentials, also
`sessionService.closeAll(role, id)`.

### Access tokens already out

The guard loads the account on every request, so disabling it applies at once, and so does `tokensValidFrom`: a change
of password refuses every access token issued before it.

`POST /auth/logout` closes the session, but its access token works until it expires (15 minutes in production). If a
project needs more, save the time of the last sign-out on the account and return it as `tokensValidFrom`.

## Errors

`AppException` is the only exception feature code throws:

```ts
throw AppException.conflict('city.errors.cannot_delete_in_use').because(error);
```

`toAppException` converts everything else: DTO validation, Nest and Multer exceptions, database constraints, and
unknown errors, which become a plain `INTERNAL_ERROR`. A 4xx is logged as one line, a 5xx with its stack and causes.

## Validation

The decorators in `decorators/` describe a field in one line and bring their translated message. Which one to use
is in [`.claude/rules/api.md`](../../.claude/rules/api.md#dtos). Unknown fields are refused, and nothing is converted
behind your back: a number stays a number unless its decorator says otherwise.

## Pagination

```ts
// repository
return paginate(this.repo.createQueryBuilder('area').orderBy('area.id', 'ASC'), query);

// controller
return mapPage(await this.areaService.findPage(query), (area) => AreaResponseDto.fromEntity(area));
```

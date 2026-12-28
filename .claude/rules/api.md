---
paths:
  - "src/modules/**"
  - "src/core/**"
  - "src/bootstrap/**"
  - "test/**"
---
# API contract

Every endpoint answers in the same shape. `test/support/api.ts` asserts it on each
response the end-to-end tests read, so a new shape fails the build.

## Successes

| Case | Status | Body |
|---|---|---|
| one thing | 200, or 201 when created | `{ "data": { ... } }` |
| a list | 200 | `{ "data": [ ... ] }` |
| a page | 200 | `{ "data": [ ... ], "pagination": { ... } }` |
| an action with something to say | 200 | `{ "data": { "message": "..." } }` (`MessageResponseDto`) |
| a deletion | 204 | none |

Handlers return the inner value: `TransformInterceptor` adds `data`. Return a page from
`mapPage(...)` as it is.

## Errors

```json
{ "statusCode": 409, "error": "CITY_NAME_EN_TAKEN", "message": "A city with this English name already exists.", "errors": [] }
```

- `error` is a stable code for programs and `message` one translated sentence for people.
  `errors` lists `{ field, message }` for a failed validation and is empty otherwise.
- Throw **only** `AppException`, with a key from the translation files:

  ```ts
  throw AppException.notFound('city.errors.not_found');                       // CITY_NOT_FOUND
  throw AppException.tooManyRequests('otp.errors.resend_cooldown', { seconds });
  throw AppException.conflict('city.errors.cannot_delete_in_use').because(error); // logs the cause
  ```

- The code comes from the key (`<namespace>.errors.<reason>`), so renaming a key changes
  the API. Nest, Multer, database and unknown errors are converted by `toAppException`.
- Catch an error only to translate it, like the foreign key in `CityService.delete`.

| Status | Meaning | Codes every endpoint already has |
|---|---|---|
| 400 | malformed request or failed validation | `VALIDATION_FAILED`, `INVALID_REQUEST`, `INVALID_DATA` |
| 401 | not signed in, or the account is disabled | `AUTH_MISSING_TOKEN`, `AUTH_INVALID_TOKEN`, `AUTH_ACCOUNT_DISABLED` |
| 403 | signed in, but not allowed | `AUTH_FORBIDDEN_ROLE`, `AUTH_PROFILE_NOT_COMPLETED` |
| 404 | the record does not exist | `ROUTE_NOT_FOUND` |
| 409 | clashes with the current data: a duplicate, a record in use, a step out of order | `DUPLICATE_RECORD`, `RELATED_RECORD` |
| 413, 422 | an upload is too large, or not acceptable | `PAYLOAD_TOO_LARGE`, `STORAGE_*` |
| 429 | too many requests, or too soon | `TOO_MANY_REQUESTS` |
| 500, 503 | our side | `INTERNAL_ERROR`, `SERVICE_UNAVAILABLE` |

## Routes and controllers

- `@Controller({ path: 'admin/cities', version: '1' })` → `/api/v1/admin/cities`. Plural,
  kebab-case, with the audience first: `admin/<plural>`, `user/<plural>`, or `<plural>`
  for public reads.
- One controller per audience, marked on the class: `@Protected(Role.ADMIN)`,
  `@Protected(Role.USER)` or `@Public()`. Add `@RequireCompletedProfile()` when a user
  must have completed the profile.
- `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`; actions are
  `PATCH /:id/<verb>`. No `PUT`.
- `POST` answers 201 on its own. Add `@HttpCode(HttpStatus.OK)` when nothing is created,
  and `@HttpCode(HttpStatus.NO_CONTENT)` to `DELETE`.
- `@Param('id', PositiveIntPipe) id: number`; `@CurrentUser('id') id: number`.
- `@AuthThrottle()` on every route where a password or a code can be guessed,
  `@UploadThrottle()` on uploads.
- Answers are sent with `Cache-Control: no-store`. A public lookup that may be cached says so:
  `@Header('Cache-Control', 'public, max-age=300')`.

## DTOs

| Field | Decorator (`core/decorators/`) |
|---|---|
| text | `@TrimmedString({ max: 128 })` |
| name of a person | `@TrimmedString({ max: 100 }) @IsName()` |
| whole number | `@IntegerField({ min: 1, max: 100 })` |
| id of a record | `@PositiveIntegerId()` |
| enum | `@EnumField(Gender)` |
| yes or no | `@BooleanField()` |
| phone | `@PhoneNumber()` |
| a day (birthday, due date) | `@IsDateOnly()`, typed `string` |
| a moment | `@IsUtcIso8601()`, typed `Date` |
| a day or a moment on one side of now | add `@IsPastDate()` or `@IsFutureDate()` |
| an object | `@NestedObject(() => AddressDto)` |
| a list of objects | `@NestedList(() => OrderItemDto, { max: 50 })` |
| new password | `@IsPassword()` |

- They are required. Add `@IsOptional()` when the field may be missing or null, and
  `@SkipIfUndefined()` when it may be missing but not null.
- Never a bare decorator of class-validator: its message is in English.
- `update-*.dto.ts` is `PartialType(Create..., { skipNullProperties: false })`.
- A list extends `PaginationQueryDto`. A new decorator takes its message from
  `Translator.trValMsg('common.validation...')`.
- A response DTO lists every field in `fromEntity`, so a new column stays private until
  someone adds it.

## Uploads

`@UseInterceptors(FileInterceptor('photo'))`, `@UploadedFile() photo?: Express.Multer.File`,
then `storageService.upload(photo, { visibility, folder })`, which validates and optimizes.
Save the returned `key`, and call `discard(previousKey)` after the database is updated. A
request holds one file; a route for several passes its own `limits` to the interceptor.

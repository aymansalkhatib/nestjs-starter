---
name: add-endpoint
description: Adds an HTTP endpoint to an existing module of this NestJS starter, from the DTO to the tests, and creates the controller of an audience when it is missing. Use when asked to add or expose a route or action, or to open a module to admins, users or the public.
argument-hint: "<module> <METHOD> <path> [what it does]"
---

# New endpoint: $ARGUMENTS

## 1. Place it

- Audience from the path: `admin/...`, `user/...`, or neither for public. The controller is
  `src/modules/<module>/controllers/<audience>-<name>.controller.ts`.
- Missing controller: create it with the class decorator of its audience, `@Protected(Role.ADMIN)`,
  `@Protected(Role.USER)` or `@Public()`, and add it to `controllers` in the module file. Never mix
  two audiences in one class. `@RequireCompletedProfile()` closes a user route to accounts that have
  not finished signing up.
- Read the module's service and one controller first, and reuse what exists.
- An action on a record is `PATCH /:id/<verb>`. A route with a fixed segment goes above `/:id`.

## 2. Write it, inside out

1. Repository: a new query only if none fits.
2. Service: the method named after the action (`deactivate`, not `deactivateByAdmin`), taking ids and
   DTOs. A user route also takes the id of the caller, and answers `notFound` for a record of
   someone else (`findOwnByIdOrFail`, `cancelOwn`). A change of status is a conditional update:
   `.claude/rules/database.md`.
3. Errors: one `AppException` per refusal, its key added in both languages
   (`npm run i18n:sync`).
4. DTO: a new file for new input, `<verb>-<name>.dto.ts` for an action (`cancel-order.dto.ts`). Labels
   for new fields in `field.json`.
5. Controller: parameters in, one service call, response DTO out. Status codes and parameter
   decorators are in `.claude/rules/api.md`.
6. `@AuthThrottle()` if a password or a code can be guessed there, `@UploadThrottle()` if it takes a
   file.

A changed entity needs a migration: `npm run migration:generate -- <Name>`.

## 3. Prove it

- Unit tests for the new rules of the service.
- In `test/`: the success, each refusal by its code, who may not call it, and parallel requests when
  it must happen once (`meetAt`).
- Add the request to `src/modules/<module>/postman/`, then `npm run postman:sync`. An end-to-end test
  fails while an endpoint is missing from the collection.
- `npm run check` and `npm run test:e2e`.

Report the full route, its audience, the response, and the error codes it can answer with.

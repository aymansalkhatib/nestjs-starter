---
paths:
  - "test/**"
  - "**/*.spec.ts"
  - "src/test-utils/**"
---
# Testing

| Level | Proves | Where |
|---|---|---|
| Unit | rules and branches of services, guards, validators, utils | `*.spec.ts` next to the file |
| End to end | routes, DTOs, queries, constraints, the response shape | `test/*.e2e-spec.ts` |

Controllers and repositories have no unit tests: a mock of TypeORM proves nothing. The
end-to-end tests cover them against a real Postgres.

## Unit

- Build the class with plain mocks: `new CityService(repository as unknown as CityRepository)`.
  No `Test.createTestingModule`.
- Assert results and codes, not calls:
  `await expect(service.delete(1)).rejects.toMatchObject({ code: 'CITY_NOT_FOUND' })`.
  Assert a call only when the call is the point (sessions closed, old photo deleted last).
- `src/test-utils/test-helpers.ts`: `createConfigMock`, `createTranslatorMock`, `createRequest`,
  `createExecutionContext`, `validateDto` (runs a DTO the way a request does).

## End to end

- `createTestApp()` boots the app of `main.ts`, with the first admin and the cities. `env` changes
  variables for that app, `customize` replaces providers. Close it in `afterAll`, never in a test:
  a failure before the close leaves the run hanging.
- The schema is dropped before each run, and the suites share it: use phone numbers and names no
  other suite uses, and expect only your own rows in a list.
- Read every response with `expectData(response, status?)` or `expectError(response, status, code)`.
  They hold every endpoint to the API contract.
- `api(app, token).post('/admin/cities').send({...})`; `signInAdmin(app)`; `signInUser(app, phone)`.
- For each endpoint: the success, the rule it enforces, and who may not call it.
- When two requests can race, `Promise.all` alone passes by luck. Hold them at the last read
  before the write, so that all of them have seen the same state:

  ```ts
  meetAt(app.get(OrderRepository), 'findById', 5);
  const responses = await Promise.all(Array.from({ length: 5 }, () => confirm(id)));
  ```

## Style

- A test name states behavior: `'refuses to delete a city that has areas'`.
- Arrange, act, assert, separated by blank lines. `it.each` for a table of inputs.
- No sleeping, no order between tests, no network.

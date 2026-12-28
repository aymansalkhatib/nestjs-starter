---
name: generate-postman-collection
description: Creates or updates the Postman collection of a module of this NestJS starter from its controllers and DTOs, and rebuilds the project collection. Use after adding, changing or removing endpoints, or when asked for Postman or API documentation.
argument-hint: "<module>"
---

# Postman collection: $ARGUMENTS

`src/modules/<module>/postman/<module>.postman_collection.json` is written by hand, one per module.
`postman/nestjs-starter.postman_collection.json` is generated from them.

1. Read the module's controllers, DTOs, and the `AppException` keys its services throw.
2. Update the module's file, or start a new one from
   [`template.postman_collection.json`](template.postman_collection.json), which shows a body, a path
   parameter and optional filters:
   - Keep the `_postman_id` of an existing file. A new file gets a fresh v4 UUID.
   - One folder per audience, each with a description: `Auth` (sign-in), `Profile` (own account),
     `User` (own records), `Admin`, `Public`.
   - Paths use `{{base_url}}` and `:orderId` parameters with an entry in `url.variable`. Optional
     filters are listed in `url.query` with `"disabled": true`.
   - `auth` is a bearer `{{admin_access_token}}` or `{{user_access_token}}`. Public requests have none.
   - Bodies hold realistic values that pass validation. Files use `formdata`.
   - Sign-in and refresh requests carry the script that saves the tokens.
3. Describe each request in this order: `### Auth`, `### Input` (table), `### Notes` only when
   something surprises, `### Errors` (table of status, `error` code and reason). Take the codes from
   the source, never from memory.
4. `npm run postman:sync`, then `npm run test:e2e -- postman`: it fails when an endpoint is missing or
   a request has no endpoint.

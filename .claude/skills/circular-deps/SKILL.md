---
name: circular-deps
description: Breaks a circular dependency between NestJS modules or providers by moving the edge that points the wrong way, without forwardRef. Use on the startup errors "circular dependency" or "can't resolve dependencies", or before one module imports another that already imports it.
argument-hint: "[ModuleA ModuleB]"
---

# Circular dependency: $ARGUMENTS

A cycle means that one import points the wrong way. Find it and move it. `forwardRef` hides the
problem and leaves the initialization order to luck.

## 1. Find the edge

- The graph today is in `.claude/rules/architecture.md`. List the `imports` of both modules:
  `grep -A8 "imports:" src/modules/*/*.module.ts`.
- Nest reports it at startup, not in the build. The `?` in the message marks the provider.
- The wrong edge is the one from the general module to the specific one: a lookup (`cities`)
  importing a feature that uses it (`users`).

## 2. Move it, first option that fits

1. **The method is in the wrong service.** Move it to the side that already depends on the other:
   "users of a city" belongs to `UserService`.
2. **Both need a third thing.** Extract it into a module of its own that imports neither.
3. **The general module must call the specific one.** Turn the call around with a registry: the
   general side defines the interface, the specific side registers itself in `onModuleInit`.
   `AuthPrincipalService` does this for the accounts of each role.
4. **Neither owns the process.** Put it in a new module that imports both.

Importing the other module's repository or entity manager is not a way out: it trades the cycle for a
broken boundary.

## 3. Prove it

`npm run check`, then `npm run test:e2e -- api-contract`: it boots the whole app, where a remaining cycle
fails. Update the graph in `.claude/rules/architecture.md` if it changed.

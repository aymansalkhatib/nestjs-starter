# Config

`loadEnvironment()` reads the env files of the current `NODE_ENV`, validates every variable with
[Zod](https://zod.dev), and stops the app with a list of what is wrong. The app and the migration commands both
start with it.

`NODE_ENV` itself is never guessed. A server that forgot it would otherwise run on the public secrets of
development. The npm scripts and the Docker image set it.

Priority, highest first: variables of the process, `env/.env.<NODE_ENV>.local` (git-ignored),
`env/.env.<NODE_ENV>`.

```ts
constructor(private readonly config: AppConfigService) {}

this.config.get('OTP_TTL_SECONDS'); // number, from the schema
```

## Adding a variable

1. Add it to the schema of its topic in `schemas/`. A new file also goes into `schemas/index.ts` and `env.schema.ts`.
   Use `z.coerce.number()` for numbers and `envBoolean()` for booleans.
2. Add it to the three files in `env/`. Give a secret a value that contains `change_me`: production refuses to start
   with it.
3. A rule across several variables goes into a `refine...` function, like `refineStorage`.

An empty value (`REDIS_URL=`) means "not set". Do not quote values: `docker run --env-file` would keep the quotes.

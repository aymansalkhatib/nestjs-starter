import { z } from 'zod';

import { envBoolean } from './env-boolean';

export const databaseSchema = z.object({
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().min(1),

  // Every table lives in this schema, so several projects can share one database.
  // Lowercase identifiers only: the name is sent unquoted in `search_path`.
  DB_SCHEMA: z.string().regex(/^[a-z_][a-z0-9_]{0,62}$/, 'use lowercase letters, digits and _'),

  // Managed Postgres needs TLS. Turn it off for a server on localhost or a private network.
  DB_SSL: envBoolean().default(true),
  // Turning this off accepts any certificate. Prefer DB_SSL_CA when the provider uses its own CA.
  DB_SSL_REJECT_UNAUTHORIZED: envBoolean().default(true),
  DB_SSL_CA: z.string().optional(),
});

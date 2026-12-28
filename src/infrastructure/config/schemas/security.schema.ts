import { z } from 'zod';

import { Environment } from '../environment.enum';

export const CORS_ALLOW_ANY = '*';

// Compared with what the browser sends, letter by letter: a final slash would never match.
const ORIGIN_PATTERN = /^(\*|[a-z][a-z\d+.-]*:\/\/[^/\s]+)$/;

export const securitySchema = z.object({
  // Comma-separated origins, for example `https://app.example.com,https://admin.example.com`.
  CORS_ORIGINS: z
    .string()
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().regex(ORIGIN_PATTERN, 'write it like https://app.example.com, no path'))
        .min(1),
    ),

  // Express `trust proxy`: `true`, `false`, a number of hops, or a CIDR/IP list.
  // https://expressjs.com/en/guide/behind-proxies.html
  TRUST_PROXY: z.string().default('loopback'),

  // Largest JSON / urlencoded body, for example `1mb`. File uploads have their own limit.
  BODY_LIMIT: z.string().default('1mb'),
});

export function refineSecurity(
  env: z.infer<typeof securitySchema> & { NODE_ENV: Environment },
  ctx: z.RefinementCtx,
): void {
  if (env.NODE_ENV === Environment.PRODUCTION && env.CORS_ORIGINS.includes(CORS_ALLOW_ANY)) {
    ctx.addIssue({
      code: 'custom',
      path: ['CORS_ORIGINS'],
      message: 'list the allowed origins: "*" is not accepted in production',
    });
  }
}

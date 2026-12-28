import { z } from 'zod';

import { Environment } from '../environment.enum';

export const serverSchema = z.object({
  NODE_ENV: z.enum(Environment),

  // Port the platform assigns (Render, Railway, Heroku, Cloud Run). Wins over APP_PORT.
  PORT: z.coerce.number().int().positive().optional(),
  APP_PORT: z.coerce.number().int().positive().default(3000),

  // Public base URL of this API, used to build absolute links.
  APP_URL: z.url(),
});

import { NestExpressApplication } from '@nestjs/platform-express';
import compression from 'compression';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';

import { AppConfigService, CORS_ALLOW_ANY } from 'infrastructure/config';

export function configureSecurity(app: NestExpressApplication, config: AppConfigService): void {
  // First, because the rate limiter and the logs read `request.ip`.
  app.set('trust proxy', parseTrustProxy(config.get('TRUST_PROXY')));

  app.use(
    helmet({
      // An API serves data, not pages: whatever a browser opens here, an uploaded file
      // included, cannot load or run anything. Only the landing page needs its own styles.
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'none'"],
          styleSrc: ["'unsafe-inline'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      xFrameOptions: { action: 'deny' },
      // Web apps on other origins embed the files under /storage.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use((_request: Request, response: Response, next: NextFunction) => {
    // Answers hold personal data. A route whose answer may be stored sets its own value.
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(
    compression({
      // Compressing a body that holds a token can leak it through its size (BREACH).
      filter: (request, response) =>
        !request.path.includes('/auth/') && compression.filter(request, response),
    }),
  );

  const origins = config.get('CORS_ORIGINS');
  app.enableCors({
    origin: origins.includes(CORS_ALLOW_ANY) ? true : origins,
    // Tokens travel in the Authorization header, so browsers never need to send cookies.
    credentials: false,
    // Headers a web app may read, besides the few that browsers always allow.
    exposedHeaders: ['X-Request-Id', 'Retry-After'],
    maxAge: 600,
  });
}

function parseTrustProxy(value: string): boolean | number | string {
  if (value === 'true' || value === 'false') return value === 'true';
  return /^\d+$/.test(value) ? Number(value) : value;
}

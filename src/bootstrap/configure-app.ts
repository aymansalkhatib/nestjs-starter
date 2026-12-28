import { VersioningType } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';

import { AppConfigService } from 'infrastructure/config';

import { configureRequests } from './configure-requests';
import { configureSecurity } from './configure-security';

/**
 * Everything the HTTP server needs before it listens, in order. `main.ts` and the
 * end-to-end tests both call it, so the tests run the server that ships.
 */
export async function configureApp(app: NestExpressApplication): Promise<void> {
  const config = app.get(AppConfigService);

  configureSecurity(app, config);
  await configureRequests(app, config);
  // `version: '1'` puts a controller under `/api/v1`. The others (probes, stored files, the
  // landing page) sit at the root. A global prefix would leave the root to Express, whose
  // 404 is an HTML page.
  app.enableVersioning({ type: VersioningType.URI, prefix: 'api/v' });

  // Proxies drop an idle connection after 60 seconds. Dropping it first would make them
  // answer 502 to a request that is already on its way.
  app.getHttpServer().keepAliveTimeout = 65_000;
  app.enableShutdownHooks();
}

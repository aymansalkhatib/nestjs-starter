import { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';

import { limitBodyDepth } from 'core/middlewares/body-depth.middleware';
import { camelCaseRequest } from 'core/middlewares/camel-case.middleware';
import { requestId } from 'core/middlewares/request-id.middleware';
import { AppConfigService } from 'infrastructure/config';
import { createI18nMiddleware } from 'infrastructure/i18n';

/** Prepares each request before Nest sees it. The app must be created with `bodyParser: false`. */
export async function configureRequests(
  app: NestExpressApplication,
  config: AppConfigService,
): Promise<void> {
  // The id and the language come before the body parser, whose errors need both.
  const i18n = await createI18nMiddleware(app);
  app.use(requestId);
  app.use((request: Request, response: Response, next: NextFunction) =>
    i18n.use(request, response, next),
  );

  const limit = config.get('BODY_LIMIT');
  app.useBodyParser('json', { limit });
  app.useBodyParser('urlencoded', { limit, extended: true });
  // Reads nested values and lists: `?filter[city]=1&ids[]=2&ids[]=3`.
  app.set('query parser', 'extended');
  app.use(limitBodyDepth);
  app.use(camelCaseRequest);
}

import { join } from 'node:path';
import { Global, INestApplication, Module } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { AcceptLanguageResolver, HeaderResolver, I18nMiddleware, I18nModule } from 'nestjs-i18n';

import { Environment } from '../config';
import { Translator } from './translator.service';

const i18nModule = I18nModule.forRoot({
  fallbackLanguage: 'en',
  loaderOptions: {
    path: join(__dirname, 'translations'),
    watch: process.env.NODE_ENV === Environment.DEVELOPMENT,
  },
  // The choice of the app comes before Accept-Language, which every browser sends on its own.
  resolvers: [new HeaderResolver(['x-lang']), AcceptLanguageResolver],
  // Created by createI18nMiddleware instead, to run before the body parser.
  disableMiddleware: true,
});

@Global()
@Module({
  imports: [i18nModule],
  providers: [Translator],
  exports: [Translator],
})
export class AppI18nModule {}

/** Detects the language of a request and keeps it available until the response is sent. */
export function createI18nMiddleware(app: INestApplication): Promise<I18nMiddleware> {
  return app.select(i18nModule).get(ModuleRef, { strict: true }).create(I18nMiddleware);
}

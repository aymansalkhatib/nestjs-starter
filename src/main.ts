// Before any import, so nothing captures the time zone of the host.
process.env.TZ = 'UTC';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';

import { loadEnvironment } from 'infrastructure/config';

import { AppModule } from './app.module';
import { configureApp } from './bootstrap/configure-app';
import { createLogger } from './bootstrap/create-logger';

async function bootstrap(): Promise<void> {
  // Before Nest starts: a bad environment stops here, and every log line has the right format.
  const { NODE_ENV, PORT, APP_PORT } = loadEnvironment();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: createLogger(NODE_ENV),
  });
  await configureApp(app);

  const port = PORT ?? APP_PORT;
  await app.listen(port);
  new Logger('Bootstrap').log(`Listening on port ${port}`);
}

void bootstrap();

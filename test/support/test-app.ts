import { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModuleBuilder } from '@nestjs/testing';

import { seedAdmin } from 'modules/admins/seeders/admin.seeder';
import { seedCities } from 'modules/cities/seeders/city.seeder';

import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/bootstrap/configure-app';

interface TestAppOptions {
  /** Variables of this app that differ from env/.env.test. */
  env?: Record<string, string>;
  /** Replaces providers: `(builder) => builder.overrideProvider(OtpSender).useValue(fake)`. */
  customize?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
}

/** The app as `main.ts` runs it, with the first admin and the sample cities in the database. */
export async function createTestApp({
  env,
  customize = (builder) => builder,
}: TestAppOptions = {}): Promise<NestExpressApplication> {
  const originalEnv = process.env;
  process.env = { ...originalEnv, ...env };
  try {
    const module = await customize(Test.createTestingModule({ imports: [AppModule] })).compile();
    const app = module.createNestApplication<NestExpressApplication>({ bodyParser: false });
    await configureApp(app);
    await app.init();

    await seedCities(app);
    await seedAdmin(app);
    return app;
  } finally {
    process.env = originalEnv;
  }
}

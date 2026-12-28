// The DataSource behind every `npm run migration:*` command. The app builds its own
// in app-database.module.ts from the same options.
process.env.TZ = 'UTC';

import { DataSource } from 'typeorm';

import { AppConfigService, loadEnvironment } from '../config';
import { buildDataSourceOptions } from './data-source-options';
import { provisionDatabase } from './database-provisioning';

async function createDataSource(): Promise<DataSource> {
  const config = new AppConfigService(loadEnvironment());
  await provisionDatabase(config);
  return new DataSource(buildDataSourceOptions(config));
}

export default createDataSource();

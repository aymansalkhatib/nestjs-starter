import { Module } from '@nestjs/common';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';

import { AppConfigService } from '../config';
import { buildDataSourceOptions } from './data-source-options';
import { provisionDatabase } from './database-provisioning';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: async (config: AppConfigService): Promise<TypeOrmModuleOptions> => {
        await provisionDatabase(config);
        return {
          ...buildDataSourceOptions(config),
          // Pending migrations run on boot. With several replicas, run
          // `migration:run:prod` once per release instead, so they do not race.
          migrationsRun: true,
        };
      },
    }),
  ],
})
export class AppDatabaseModule {}

import { Global, Module } from '@nestjs/common';

import { AppConfigService } from '../config';
import { RedisConnection } from '../redis';
import { CacheDriver } from './cache.driver';
import { CacheService } from './cache.service';
import { NoopCacheDriver } from './noop-cache.driver';
import { RedisCacheDriver } from './redis-cache.driver';

@Global()
@Module({
  providers: [
    {
      provide: CacheDriver,
      inject: [AppConfigService, RedisConnection],
      useFactory: (config: AppConfigService, { client }: RedisConnection): CacheDriver =>
        client
          ? new RedisCacheDriver(client, config.get('REDIS_KEY_PREFIX'))
          : new NoopCacheDriver(),
    },
    CacheService,
  ],
  exports: [CacheService],
})
export class AppCacheModule {}

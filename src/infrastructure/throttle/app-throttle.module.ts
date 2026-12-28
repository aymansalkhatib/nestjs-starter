import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { seconds, ThrottlerModule, ThrottlerModuleOptions } from '@nestjs/throttler';

import { AppConfigService } from '../config';
import { RedisConnection } from '../redis';
import { AppThrottlerGuard } from './app-throttler.guard';
import { RedisThrottlerStorage } from './redis-throttler.storage';
import { ThrottlerName } from './throttle.decorators';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService, RedisConnection],
      useFactory: (
        config: AppConfigService,
        { client }: RedisConnection,
      ): ThrottlerModuleOptions => ({
        storage: client
          ? new RedisThrottlerStorage(client, config.get('REDIS_KEY_PREFIX'))
          : undefined,
        throttlers: [
          {
            name: ThrottlerName.DEFAULT,
            ttl: seconds(config.get('THROTTLE_TTL_SECONDS')),
            limit: config.get('THROTTLE_LIMIT'),
          },
          {
            name: ThrottlerName.AUTH,
            ttl: seconds(config.get('AUTH_THROTTLE_TTL_SECONDS')),
            limit: config.get('AUTH_THROTTLE_LIMIT'),
          },
          {
            name: ThrottlerName.UPLOAD,
            ttl: seconds(config.get('UPLOAD_THROTTLE_TTL_SECONDS')),
            limit: config.get('UPLOAD_THROTTLE_LIMIT'),
          },
        ],
      }),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: AppThrottlerGuard }],
})
export class AppThrottleModule {}

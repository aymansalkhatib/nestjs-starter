import { ClassSerializerInterceptor, Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { i18nValidationErrorFactory } from 'nestjs-i18n';

import { CoreAuthModule } from 'core/auth/core-auth.module';
import { GlobalExceptionFilter } from 'core/exceptions/global-exception.filter';
import { SnakeCaseInterceptor } from 'core/interceptors/snake-case.interceptor';
import { TransformInterceptor } from 'core/interceptors/transform.interceptor';
import { AppCacheModule } from 'infrastructure/cache';
import { AppConfigModule } from 'infrastructure/config';
import { AppDatabaseModule } from 'infrastructure/database';
import { AppHealthModule } from 'infrastructure/health';
import { AppI18nModule } from 'infrastructure/i18n';
import { AppJwtModule } from 'infrastructure/jwt';
import { PushNotificationModule } from 'infrastructure/notifications';
import { OtpSenderModule } from 'infrastructure/otp-sender';
import { RedisModule } from 'infrastructure/redis';
import { StorageModule } from 'infrastructure/storage';
import { AppThrottleModule } from 'infrastructure/throttle';
import { AdminsModule } from 'modules/admins/admins.module';
import { AreasModule } from 'modules/areas/areas.module';
import { CitiesModule } from 'modules/cities/cities.module';
import { OtpsModule } from 'modules/otps/otps.module';
import { SessionsModule } from 'modules/sessions/sessions.module';
import { UsersModule } from 'modules/users/users.module';

import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    // Infrastructure
    AppConfigModule,
    AppDatabaseModule,
    RedisModule,
    AppCacheModule,
    AppI18nModule,
    AppJwtModule,
    StorageModule,
    OtpSenderModule,
    PushNotificationModule,
    AppHealthModule,
    ScheduleModule.forRoot(),

    // Global guards, in the order they run: rate limit first, then authentication.
    AppThrottleModule,
    CoreAuthModule,

    // Features
    AdminsModule,
    AreasModule,
    CitiesModule,
    OtpsModule,
    SessionsModule,
    UsersModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        exceptionFactory: i18nValidationErrorFactory,
      }),
    },
    // The last one listed sees the response first: serialize, rename keys, then wrap.
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_INTERCEPTOR, useClass: SnakeCaseInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
  ],
})
export class AppModule {}

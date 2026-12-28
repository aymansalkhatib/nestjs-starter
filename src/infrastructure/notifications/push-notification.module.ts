import { Global, Module } from '@nestjs/common';
import { cert, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

import { AppConfigService } from '../config';
import { DisabledPushNotificationService } from './disabled-push-notification.service';
import { FirebasePushNotificationService } from './firebase-push-notification.service';
import { PushNotificationService } from './push-notification.service';

@Global()
@Module({
  providers: [
    {
      provide: PushNotificationService,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService): PushNotificationService => {
        const account = config.get('NOTIFICATIONS_FIREBASE_SERVICE_ACCOUNT');
        if (!account) return new DisabledPushNotificationService();

        const app = initializeApp({
          credential: cert({
            projectId: account.project_id,
            clientEmail: account.client_email,
            privateKey: account.private_key,
          }),
        });
        return new FirebasePushNotificationService(getMessaging(app));
      },
    },
  ],
  exports: [PushNotificationService],
})
export class PushNotificationModule {}

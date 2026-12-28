import { PushNotificationService, PushResult } from './push-notification.service';

/**
 * Bound when no Firebase account is configured. The app boots without push, and a
 * send fails loudly instead of pretending the notification was delivered.
 */
export class DisabledPushNotificationService extends PushNotificationService {
  sendToToken(): Promise<void> {
    return this.reject();
  }

  sendToTokens(): Promise<PushResult> {
    return this.reject();
  }

  sendToTopic(): Promise<void> {
    return this.reject();
  }

  subscribeToTopic(): Promise<void> {
    return this.reject();
  }

  unsubscribeFromTopic(): Promise<void> {
    return this.reject();
  }

  private reject(): Promise<never> {
    return Promise.reject(new Error('Set NOTIFICATIONS_FIREBASE_SERVICE_ACCOUNT to send push'));
  }
}

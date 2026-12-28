import { BaseMessage, Messaging } from 'firebase-admin/messaging';

import {
  PushFailure,
  PushNotification,
  PushNotificationService,
  PushResult,
} from './push-notification.service';

/** The most tokens FCM accepts in one multicast call. */
const MULTICAST_LIMIT = 500;

export class FirebasePushNotificationService extends PushNotificationService {
  constructor(private readonly messaging: Messaging) {
    super();
  }

  async sendToToken(token: string, notification: PushNotification): Promise<void> {
    await this.messaging.send({ token, ...toMessage(notification) });
  }

  async sendToTokens(tokens: string[], notification: PushNotification): Promise<PushResult> {
    const message = toMessage(notification);
    const failures: PushFailure[] = [];

    for (let start = 0; start < tokens.length; start += MULTICAST_LIMIT) {
      const batch = tokens.slice(start, start + MULTICAST_LIMIT);
      const { responses } = await this.messaging.sendEachForMulticast({
        tokens: batch,
        ...message,
      });
      responses.forEach(({ error }, index) => {
        if (error) failures.push({ token: batch[index], code: error.code });
      });
    }

    return { successCount: tokens.length - failures.length, failures };
  }

  async sendToTopic(topic: string, notification: PushNotification): Promise<void> {
    await this.messaging.send({ topic, ...toMessage(notification) });
  }

  async subscribeToTopic(tokens: string[], topic: string): Promise<void> {
    await this.messaging.subscribeToTopic(tokens, topic);
  }

  async unsubscribeFromTopic(tokens: string[], topic: string): Promise<void> {
    await this.messaging.unsubscribeFromTopic(tokens, topic);
  }
}

function toMessage(notification: PushNotification): BaseMessage {
  const { title, body, data, priority = 'normal', ttlSeconds, sound = 'default' } = notification;
  return {
    notification: { title, body },
    data,
    android: {
      priority,
      ttl: ttlSeconds === undefined ? undefined : ttlSeconds * 1000,
      notification: { sound },
    },
    apns: {
      headers: { 'apns-priority': priority === 'high' ? '10' : '5' },
      payload: { aps: { sound } },
    },
  };
}

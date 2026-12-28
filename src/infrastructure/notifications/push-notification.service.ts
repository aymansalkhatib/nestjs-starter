export interface PushNotification {
  title: string;
  body: string;
  /** Flat map: FCM only accepts string values. */
  data?: Record<string, string>;
  priority?: 'high' | 'normal';
  /** Android only: how long an undelivered notification is kept. */
  ttlSeconds?: number;
  /** Defaults to the sound of the device. */
  sound?: string;
}

export interface PushFailure {
  token: string;
  /** Delete the token on `messaging/registration-token-not-registered`. */
  code: string;
}

export interface PushResult {
  successCount: number;
  failures: PushFailure[];
}

/** Sends push notifications. The module binds the implementation the environment allows. */
export abstract class PushNotificationService {
  abstract sendToToken(token: string, notification: PushNotification): Promise<void>;
  abstract sendToTokens(tokens: string[], notification: PushNotification): Promise<PushResult>;
  abstract sendToTopic(topic: string, notification: PushNotification): Promise<void>;
  abstract subscribeToTopic(tokens: string[], topic: string): Promise<void>;
  abstract unsubscribeFromTopic(tokens: string[], topic: string): Promise<void>;
}

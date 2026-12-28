import { Messaging } from 'firebase-admin/messaging';

import { FirebasePushNotificationService } from './firebase-push-notification.service';

describe('FirebasePushNotificationService', () => {
  const messaging = {
    send: jest.fn(),
    sendEachForMulticast: jest.fn(),
    subscribeToTopic: jest.fn(),
    unsubscribeFromTopic: jest.fn(),
  };
  const service = new FirebasePushNotificationService(messaging as unknown as Messaging);
  const notification = { title: 'Hello', body: 'World' };

  beforeEach(() => jest.resetAllMocks());

  it('sends to one device with sensible platform defaults', async () => {
    await service.sendToToken('token', { ...notification, ttlSeconds: 60, priority: 'high' });

    expect(messaging.send).toHaveBeenCalledWith(
      expect.objectContaining({
        token: 'token',
        notification: { title: 'Hello', body: 'World' },
        android: { priority: 'high', ttl: 60_000, notification: { sound: 'default' } },
      }),
    );
  });

  it('splits a long list into batches and names each token that failed', async () => {
    const tokens = Array.from({ length: 501 }, (_, index) => `token-${index}`);
    messaging.sendEachForMulticast.mockImplementation(
      ({ tokens: batch }: { tokens: string[] }) => ({
        responses: batch.map((token) =>
          token === 'token-500'
            ? { success: false, error: { code: 'messaging/registration-token-not-registered' } }
            : { success: true },
        ),
      }),
    );

    const result = await service.sendToTokens(tokens, notification);

    expect(messaging.sendEachForMulticast).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      successCount: 500,
      failures: [{ token: 'token-500', code: 'messaging/registration-token-not-registered' }],
    });
  });

  it('sends to a topic and manages its subscribers', async () => {
    await service.sendToTopic('news', notification);
    await service.subscribeToTopic(['a'], 'news');
    await service.unsubscribeFromTopic(['a'], 'news');

    expect(messaging.send).toHaveBeenCalledWith(expect.objectContaining({ topic: 'news' }));
    expect(messaging.subscribeToTopic).toHaveBeenCalledWith(['a'], 'news');
    expect(messaging.unsubscribeFromTopic).toHaveBeenCalledWith(['a'], 'news');
  });
});

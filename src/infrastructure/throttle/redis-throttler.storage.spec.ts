import Redis from 'ioredis';

import { RedisThrottlerStorage } from './redis-throttler.storage';

describe('RedisThrottlerStorage', () => {
  const redis = { eval: jest.fn() };
  const storage = new RedisThrottlerStorage(redis as unknown as Redis, 'app');
  const hit = () => storage.increment('client', 60_000, 1, 30_000, 'auth');

  afterAll(() => storage.onApplicationShutdown());

  it('reads the counters Redis returns, in seconds', async () => {
    redis.eval.mockResolvedValueOnce([2, 29_500, 29_500]);

    await expect(hit()).resolves.toEqual({
      totalHits: 2,
      timeToExpire: 30,
      isBlocked: true,
      timeToBlockExpire: 30,
    });
  });

  it('keeps counting in memory while Redis is down', async () => {
    redis.eval.mockRejectedValue(new Error('connection refused'));

    await expect(hit()).resolves.toMatchObject({ totalHits: 1, isBlocked: false });
    await expect(hit()).resolves.toMatchObject({ isBlocked: true });
  });
});

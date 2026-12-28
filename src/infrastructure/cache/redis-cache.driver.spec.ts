import Redis from 'ioredis';

import { RedisCacheDriver } from './redis-cache.driver';

describe('RedisCacheDriver', () => {
  const redis = { get: jest.fn(), set: jest.fn(), unlink: jest.fn() };
  const driver = new RedisCacheDriver(redis as unknown as Redis, 'app');

  beforeEach(() => jest.resetAllMocks());

  it('reads JSON under the prefixed key', async () => {
    redis.get.mockResolvedValue('{"id":1}');

    await expect(driver.get('users:1')).resolves.toEqual({ id: 1 });
    expect(redis.get).toHaveBeenCalledWith('app:users:1');
  });

  it('returns null for a missing key', async () => {
    redis.get.mockResolvedValue(null);

    await expect(driver.get('users:1')).resolves.toBeNull();
  });

  it('writes JSON with an expiry', async () => {
    await driver.set('users:1', { id: 1 }, 300);

    expect(redis.set).toHaveBeenCalledWith('app:users:1', '{"id":1}', 'EX', 300);
  });

  it('removes a key', async () => {
    await driver.delete('users:1');

    expect(redis.unlink).toHaveBeenCalledWith('app:users:1');
  });
});

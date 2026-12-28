import { Logger } from '@nestjs/common';

import { CacheDriver } from './cache.driver';
import { CacheService } from './cache.service';
import { NoopCacheDriver } from './noop-cache.driver';

describe('CacheService', () => {
  let driver: jest.Mocked<CacheDriver>;
  let service: CacheService;

  beforeEach(() => {
    driver = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(undefined),
      delete: jest.fn().mockResolvedValue(undefined),
    };
    service = new CacheService(driver);
  });

  describe('getOrSet', () => {
    it('returns the cached value without loading it again', async () => {
      driver.get.mockResolvedValue({ id: 1 });
      const load = jest.fn();

      await expect(service.getOrSet('key', load, 60)).resolves.toEqual({ id: 1 });
      expect(load).not.toHaveBeenCalled();
    });

    it('loads and caches the value on a miss', async () => {
      await expect(service.getOrSet('key', () => Promise.resolve('fresh'), 60)).resolves.toBe(
        'fresh',
      );
      expect(driver.set).toHaveBeenCalledWith('key', 'fresh', 60);
    });

    it('does not cache a null result', async () => {
      await expect(service.getOrSet('key', () => Promise.resolve(null), 60)).resolves.toBeNull();
      expect(driver.set).not.toHaveBeenCalled();
    });

    it('propagates a failure of the loader', async () => {
      const load = () => Promise.reject(new Error('database offline'));

      await expect(service.getOrSet('key', load, 60)).rejects.toThrow('database offline');
    });
  });

  describe('when the backend is down', () => {
    const offline = new Error('connection refused');

    beforeEach(() => {
      driver.get.mockRejectedValue(offline);
      driver.set.mockRejectedValue(offline);
      driver.delete.mockRejectedValue(offline);
    });

    it('serves the loaded value as if it were a miss', async () => {
      await expect(service.getOrSet('key', () => Promise.resolve('fresh'), 60)).resolves.toBe(
        'fresh',
      );
    });

    it('skips writes and deletions', async () => {
      await expect(service.set('key', 1, 60)).resolves.toBeUndefined();
      await expect(service.delete('key')).resolves.toBeUndefined();
    });

    it('logs once per outage and once on recovery', async () => {
      const warn = jest.spyOn(Logger.prototype, 'warn').mockClear();
      const log = jest.spyOn(Logger.prototype, 'log').mockClear();

      await service.get('key');
      await service.get('key');
      expect(warn).toHaveBeenCalledTimes(1);

      driver.get.mockResolvedValue(null);
      await service.get('key');
      expect(log).toHaveBeenCalledTimes(1);
    });
  });

  it('loads every time with the noop driver', async () => {
    const load = jest.fn().mockResolvedValue('value');
    const uncached = new CacheService(new NoopCacheDriver());

    await uncached.getOrSet('key', load, 60);
    await uncached.getOrSet('key', load, 60);
    await uncached.delete('key');

    expect(load).toHaveBeenCalledTimes(2);
  });
});

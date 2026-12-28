/** Storage behind CacheService. Extend it to add a backend. */
export abstract class CacheDriver {
  abstract get<T>(key: string): Promise<T | null>;
  abstract set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  abstract delete(key: string): Promise<void>;
}

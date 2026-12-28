import type { EnvironmentConfig } from './env.schema';

/** Typed access to the validated environment: the key gives the value its type. */
export class AppConfigService {
  constructor(private readonly env: EnvironmentConfig) {}

  get<K extends keyof EnvironmentConfig>(key: K): EnvironmentConfig[K] {
    return this.env[key];
  }
}

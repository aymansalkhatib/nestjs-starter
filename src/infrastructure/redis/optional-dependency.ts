import { Logger } from '@nestjs/common';

/**
 * Runs calls to a service the app can live without, using a fallback while it is
 * down. Logs one line when an outage starts and one when it ends, however many
 * calls fail in between.
 */
export class OptionalDependency {
  private readonly logger: Logger;
  private isDown = false;

  constructor(owner: string) {
    this.logger = new Logger(owner);
  }

  async run<T>(call: () => Promise<T>, fallback: () => T | Promise<T>): Promise<T> {
    try {
      const result = await call();
      if (this.isDown) this.logger.log('Redis is available again');
      this.isDown = false;
      return result;
    } catch (error) {
      if (!this.isDown) this.logger.warn(`Carrying on without Redis: ${String(error)}`);
      this.isDown = true;
      return fallback();
    }
  }
}

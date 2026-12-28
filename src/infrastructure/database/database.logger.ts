import { Logger } from '@nestjs/common';
import { Logger as TypeOrmLogger } from 'typeorm';

/**
 * Sends the messages of TypeORM to the log of the app. The parameters of a query stay out:
 * they hold phone numbers, hashes and whatever people typed. TypeORM's own logger prints them.
 */
export class DatabaseLogger implements TypeOrmLogger {
  private readonly logger = new Logger('Database');

  /** Called for a query over `maxQueryExecutionTime`. */
  logQuerySlow(milliseconds: number, query: string): void {
    this.logger.warn(`Took ${milliseconds} ms: ${query}`);
  }

  /** Progress of the migrations, at boot and on the command line. */
  logSchemaBuild(message: string): void {
    this.logger.log(message);
  }

  logMigration(message: string): void {
    this.logger.log(message);
  }

  log(level: 'log' | 'info' | 'warn', message: string): void {
    if (level === 'warn') this.logger.warn(message);
  }

  logQuery(): void {}

  /** Whoever handles the error logs it, unless it is expected: a duplicate name is a 409. */
  logQueryError(): void {}
}

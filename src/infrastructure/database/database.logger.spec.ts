import { Logger } from '@nestjs/common';

import { DatabaseLogger } from './database.logger';

describe('DatabaseLogger', () => {
  const logger = new DatabaseLogger();
  const log = jest.spyOn(Logger.prototype, 'log');
  const warn = jest.spyOn(Logger.prototype, 'warn');

  beforeEach(() => jest.clearAllMocks());

  it('reports slow queries and warnings', () => {
    logger.logQuerySlow(1500, 'SELECT 1');
    logger.log('warn', 'something is odd');
    logger.log('info', 'connected');

    expect(warn.mock.calls).toEqual([['Took 1500 ms: SELECT 1'], ['something is odd']]);
  });

  it('shows the progress of the migrations', () => {
    logger.logSchemaBuild('1 migration is new');
    logger.logMigration('Migration failed');

    expect(log.mock.calls).toEqual([['1 migration is new'], ['Migration failed']]);
  });
});

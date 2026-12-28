import { ConsoleLogger } from '@nestjs/common';

import { Environment } from 'infrastructure/config';

/** Readable colored lines while developing, one JSON object per line in production. */
export function createLogger(environment: Environment): ConsoleLogger {
  const isProduction = environment === Environment.PRODUCTION;
  return new ConsoleLogger({
    json: isProduction,
    logLevels: isProduction ? ['log', 'warn', 'error', 'fatal'] : undefined,
  });
}

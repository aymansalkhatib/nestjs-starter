import { Logger } from '@nestjs/common';

// Failure tests log on purpose, and the noise would hide a real problem. A test that
// checks a log line spies on the same method.
for (const method of ['log', 'warn', 'error', 'debug', 'verbose', 'fatal'] as const) {
  jest.spyOn(Logger.prototype, method).mockImplementation(() => undefined);
}

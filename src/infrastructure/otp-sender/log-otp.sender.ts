import { Injectable, Logger } from '@nestjs/common';

import { AppConfigService, Environment } from '../config';
import { OtpSender } from './otp-sender';

/**
 * Development stand-in: writes the code to the log. In production it refuses, so a
 * project that forgot to bind a real sender neither leaks codes into its logs nor
 * tells users that a message is on its way.
 */
@Injectable()
export class LogOtpSender extends OtpSender {
  private readonly logger = new Logger(LogOtpSender.name);

  constructor(private readonly config: AppConfigService) {
    super();
  }

  send(phone: string, code: string): Promise<void> {
    if (this.config.get('NODE_ENV') === Environment.PRODUCTION) {
      return Promise.reject(new Error('No OTP sender is configured: see otp-sender.module.ts'));
    }
    this.logger.log(`OTP for ${phone}: ${code}`);
    return Promise.resolve();
  }
}

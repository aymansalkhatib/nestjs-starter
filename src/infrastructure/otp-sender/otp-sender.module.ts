import { Global, Module } from '@nestjs/common';

import { LogOtpSender } from './log-otp.sender';
import { OtpSender } from './otp-sender';

@Global()
@Module({
  // TODO(per-project): bind a real sender before going live.
  providers: [{ provide: OtpSender, useClass: LogOtpSender }],
  exports: [OtpSender],
})
export class OtpSenderModule {}

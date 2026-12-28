import { Logger } from '@nestjs/common';

import { createConfigMock } from 'test-utils/test-helpers';

import { Environment } from '../config';
import { LogOtpSender } from './log-otp.sender';

describe('LogOtpSender', () => {
  const log = jest.spyOn(Logger.prototype, 'log');

  beforeEach(() => log.mockClear());

  it('writes the code to the log in development', async () => {
    const sender = new LogOtpSender(createConfigMock({ NODE_ENV: Environment.DEVELOPMENT }));

    await sender.send('+963936000001', '123456');

    expect(log).toHaveBeenCalledWith(expect.stringContaining('123456'));
  });

  it('refuses in production and never logs the code', async () => {
    const sender = new LogOtpSender(createConfigMock({ NODE_ENV: Environment.PRODUCTION }));

    await expect(sender.send('+963936000001', '123456')).rejects.toThrow('No OTP sender');
    expect(log).not.toHaveBeenCalled();
  });
});

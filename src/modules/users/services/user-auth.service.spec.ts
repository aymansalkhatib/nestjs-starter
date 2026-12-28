import { Role } from 'domain/enums/role.enum';
import { OtpPurpose } from 'modules/otps/enums/otp-purpose.enum';
import { OtpService } from 'modules/otps/services/otp.service';
import { SessionService } from 'modules/sessions/services/session.service';

import { UserService } from './user.service';
import { UserAuthService } from './user-auth.service';

describe('UserAuthService', () => {
  const PHONE = '+963936000001';
  const userService = { findOrCreateByPhone: jest.fn(), buildResponseDto: jest.fn() };
  const otpService = { issue: jest.fn(), verify: jest.fn() };
  const sessionService = { open: jest.fn() };
  const service = new UserAuthService(
    userService as unknown as UserService,
    otpService as unknown as OtpService,
    sessionService as unknown as SessionService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    userService.findOrCreateByPhone.mockResolvedValue({ id: 1, isProfileCompleted: false });
    userService.buildResponseDto.mockResolvedValue({ id: 1 });
    sessionService.open.mockResolvedValue({ accessToken: 'a', refreshToken: 'r' });
  });

  it('asks for a sign-in code', async () => {
    await service.requestOtp(PHONE);

    expect(otpService.issue).toHaveBeenCalledWith(PHONE, OtpPurpose.USER_LOGIN);
  });

  it('opens a session after the code is verified', async () => {
    await expect(service.verifyOtp(PHONE, '123456')).resolves.toEqual({
      accessToken: 'a',
      refreshToken: 'r',
      user: { id: 1 },
      requiresProfileCompletion: true,
    });
    expect(sessionService.open).toHaveBeenCalledWith(Role.USER, 1);
  });

  it('creates no account and no session for a wrong code', async () => {
    otpService.verify.mockRejectedValue(new Error('wrong code'));

    await expect(service.verifyOtp(PHONE, '000000')).rejects.toThrow('wrong code');
    expect(userService.findOrCreateByPhone).not.toHaveBeenCalled();
    expect(sessionService.open).not.toHaveBeenCalled();
  });
});

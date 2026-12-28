import { Injectable } from '@nestjs/common';

import { Role } from 'domain/enums/role.enum';
import { OtpPurpose } from 'modules/otps/enums/otp-purpose.enum';
import { IssuedOtp, OtpService } from 'modules/otps/services/otp.service';
import { SessionService } from 'modules/sessions/services/session.service';

import { UserLoginResponseDto } from '../dto/user-login-response.dto';
import { UserService } from './user.service';

/** Sign-in with a code sent to the phone. */
@Injectable()
export class UserAuthService {
  constructor(
    private readonly userService: UserService,
    private readonly otpService: OtpService,
    private readonly sessionService: SessionService,
  ) {}

  requestOtp(phone: string): Promise<IssuedOtp> {
    return this.otpService.issue(phone, OtpPurpose.USER_LOGIN);
  }

  async verifyOtp(phone: string, code: string): Promise<UserLoginResponseDto> {
    await this.otpService.verify(phone, OtpPurpose.USER_LOGIN, code);

    const user = await this.userService.findOrCreateByPhone(phone);
    const tokens = await this.sessionService.open(Role.USER, user.id);
    return {
      ...tokens,
      user: await this.userService.buildResponseDto(user),
      requiresProfileCompletion: !user.isProfileCompleted,
    };
  }
}

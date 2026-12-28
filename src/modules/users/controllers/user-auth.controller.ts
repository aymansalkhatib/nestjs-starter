import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';

import { Public } from 'core/decorators/public.decorator';
import { Translator } from 'infrastructure/i18n';
import { AuthThrottle } from 'infrastructure/throttle';

import { OtpRequestDto } from '../dto/otp-request.dto';
import { OtpRequestResponseDto } from '../dto/otp-request-response.dto';
import { OtpVerifyDto } from '../dto/otp-verify.dto';
import { UserLoginResponseDto } from '../dto/user-login-response.dto';
import { UserAuthService } from '../services/user-auth.service';

@Public()
@AuthThrottle()
@Controller({ path: 'auth/user/otp', version: '1' })
export class UserAuthController {
  constructor(
    private readonly userAuthService: UserAuthService,
    private readonly translator: Translator,
  ) {}

  @Post('request')
  @HttpCode(HttpStatus.OK)
  async requestOtp(@Body() dto: OtpRequestDto): Promise<OtpRequestResponseDto> {
    const otp = await this.userAuthService.requestOtp(dto.phone);
    const messageKey = otp.isSent ? 'otp.messages.code_sent' : 'otp.messages.delivery_failed';
    return { message: this.translator.tr(messageKey), ...otp };
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  verifyOtp(@Body() dto: OtpVerifyDto): Promise<UserLoginResponseDto> {
    return this.userAuthService.verifyOtp(dto.phone, dto.code);
  }
}

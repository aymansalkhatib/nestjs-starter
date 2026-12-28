import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';

import { Public } from 'core/decorators/public.decorator';
import { AuthThrottle } from 'infrastructure/throttle';

import { AdminLoginDto } from '../dto/admin-login.dto';
import { AdminLoginResponseDto } from '../dto/admin-login-response.dto';
import { AdminAuthService } from '../services/admin-auth.service';

@Public()
@AuthThrottle()
@Controller({ path: 'auth/admin', version: '1' })
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: AdminLoginDto): Promise<AdminLoginResponseDto> {
    return this.adminAuthService.login(dto);
  }
}

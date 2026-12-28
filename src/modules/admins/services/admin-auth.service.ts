import { Injectable } from '@nestjs/common';

import { AppException } from 'core/exceptions/app.exception';
import { Role } from 'domain/enums/role.enum';
import { SessionService } from 'modules/sessions/services/session.service';

import { AdminLoginDto } from '../dto/admin-login.dto';
import { AdminLoginResponseDto } from '../dto/admin-login-response.dto';
import { AdminService } from './admin.service';

/** Sign-in with a username and a password. */
@Injectable()
export class AdminAuthService {
  constructor(
    private readonly adminService: AdminService,
    private readonly sessionService: SessionService,
  ) {}

  async login({ username, password }: AdminLoginDto): Promise<AdminLoginResponseDto> {
    const admin = await this.adminService.findByCredentials(username, password);
    if (!admin) throw AppException.unauthorized('admin.errors.invalid_credentials');

    const tokens = await this.sessionService.open(Role.ADMIN, admin.id);
    return { ...tokens, user: await this.adminService.buildResponseDto(admin) };
  }
}

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { CurrentUser } from 'core/decorators/current-user.decorator';
import { Protected } from 'core/decorators/protected.decorator';
import { Role } from 'domain/enums/role.enum';
import { AuthThrottle, UploadThrottle } from 'infrastructure/throttle';

import { AdminResponseDto } from '../dto/admin-response.dto';
import { UpdateAdminMeDto } from '../dto/update-admin-me.dto';
import { AdminService } from '../services/admin.service';

@Protected(Role.ADMIN)
@Controller({ path: 'admin/me', version: '1' })
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  async findMe(@CurrentUser('id') id: number): Promise<AdminResponseDto> {
    return this.adminService.buildResponseDto(await this.adminService.findByIdOrFail(id));
  }

  /** Checks a password, so it has the rate limit of a sign-in. */
  @Patch()
  @AuthThrottle()
  async updateMe(
    @CurrentUser('id') id: number,
    @Body() dto: UpdateAdminMeDto,
  ): Promise<AdminResponseDto> {
    return this.adminService.buildResponseDto(await this.adminService.updateMe(id, dto));
  }

  @Post('photo')
  @HttpCode(HttpStatus.OK)
  @UploadThrottle()
  @UseInterceptors(FileInterceptor('photo'))
  async updatePhoto(
    @CurrentUser('id') id: number,
    @UploadedFile() photo?: Express.Multer.File,
  ): Promise<AdminResponseDto> {
    return this.adminService.buildResponseDto(await this.adminService.updatePhoto(id, photo));
  }
}

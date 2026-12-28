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
import { UploadThrottle } from 'infrastructure/throttle';

import { CompleteUserProfileDto } from '../dto/complete-user-profile.dto';
import { UpdateUserMeDto } from '../dto/update-user-me.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { UserService } from '../services/user.service';

/** Open before the profile is completed, because this is where it gets completed. */
@Protected(Role.USER)
@Controller({ path: 'user/me', version: '1' })
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  async findMe(@CurrentUser('id') id: number): Promise<UserResponseDto> {
    return this.userService.buildResponseDto(await this.userService.findByIdOrFail(id));
  }

  @Patch()
  async updateMe(
    @CurrentUser('id') id: number,
    @Body() dto: UpdateUserMeDto,
  ): Promise<UserResponseDto> {
    return this.userService.buildResponseDto(await this.userService.updateProfile(id, dto));
  }

  @Post('photo')
  @HttpCode(HttpStatus.OK)
  @UploadThrottle()
  @UseInterceptors(FileInterceptor('photo'))
  async updatePhoto(
    @CurrentUser('id') id: number,
    @UploadedFile() photo?: Express.Multer.File,
  ): Promise<UserResponseDto> {
    return this.userService.buildResponseDto(await this.userService.updatePhoto(id, photo));
  }

  @Post('complete-profile')
  @HttpCode(HttpStatus.OK)
  async completeProfile(
    @CurrentUser('id') id: number,
    @Body() dto: CompleteUserProfileDto,
  ): Promise<UserResponseDto> {
    return this.userService.buildResponseDto(await this.userService.completeProfile(id, dto));
  }
}

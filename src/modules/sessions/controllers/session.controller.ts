import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';

import { Public } from 'core/decorators/public.decorator';
import { MessageResponseDto } from 'core/dto/message-response.dto';
import { Translator } from 'infrastructure/i18n';

import { RefreshResponseDto } from '../dto/refresh-response.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { SessionService } from '../services/session.service';

/**
 * The same two routes serve every role. They keep the default rate limit: a refresh token
 * cannot be guessed, and all the phones of one mobile network may share an IP address.
 */
@Public()
@Controller({ path: 'auth', version: '1' })
export class SessionController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly translator: Translator,
  ) {}

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto): Promise<RefreshResponseDto> {
    return this.sessionService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Body() dto: RefreshTokenDto): Promise<MessageResponseDto> {
    await this.sessionService.close(dto.refreshToken);
    return { message: this.translator.tr('auth.messages.logout_success') };
  }
}

import { Controller, Get, Header, Res } from '@nestjs/common';
import type { Response } from 'express';

import { Public } from 'core/decorators/public.decorator';

import { type AppInfo, AppService } from './app.service';
import { renderLandingPage } from './landing-page';

@Public()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  showLandingPage(@Res() response: Response): void {
    response.send(renderLandingPage(this.appService.getInfo()));
  }

  @Get('api/info')
  showInfo(): AppInfo {
    return this.appService.getInfo();
  }
}

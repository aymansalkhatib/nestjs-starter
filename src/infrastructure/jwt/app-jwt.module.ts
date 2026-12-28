import { Global, Module } from '@nestjs/common';

import { AppJwtService } from './app-jwt.service';

@Global()
@Module({
  providers: [AppJwtService],
  exports: [AppJwtService],
})
export class AppJwtModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CitiesModule } from 'modules/cities/cities.module';
import { OtpsModule } from 'modules/otps/otps.module';
import { SessionsModule } from 'modules/sessions/sessions.module';

import { AdminUserController } from './controllers/admin-user.controller';
import { UserController } from './controllers/user.controller';
import { UserAuthController } from './controllers/user-auth.controller';
import { UserEntity } from './entities/user.entity';
import { UserRepository } from './repositories/user.repository';
import { UserService } from './services/user.service';
import { UserAuthService } from './services/user-auth.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity]), CitiesModule, OtpsModule, SessionsModule],
  controllers: [UserAuthController, UserController, AdminUserController],
  providers: [UserRepository, UserService, UserAuthService],
  exports: [UserService],
})
export class UsersModule {}

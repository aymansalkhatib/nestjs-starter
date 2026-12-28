import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SessionsModule } from 'modules/sessions/sessions.module';

import { AdminController } from './controllers/admin.controller';
import { AdminAuthController } from './controllers/admin-auth.controller';
import { AdminEntity } from './entities/admin.entity';
import { AdminRepository } from './repositories/admin.repository';
import { AdminService } from './services/admin.service';
import { AdminAuthService } from './services/admin-auth.service';

@Module({
  imports: [TypeOrmModule.forFeature([AdminEntity]), SessionsModule],
  controllers: [AdminAuthController, AdminController],
  providers: [AdminRepository, AdminService, AdminAuthService],
})
export class AdminsModule {}

import { Module } from '@nestjs/common';
import { AdminAuthController } from './presentation/admin-auth.controller';
import { AdminAuthService } from './applications/admin-auth.service';
import { StaffModule } from '@modules/staff/staff.module';

@Module({
  imports: [StaffModule],
  controllers: [AdminAuthController],
  providers: [AdminAuthService],
})
export class AuthModule {}

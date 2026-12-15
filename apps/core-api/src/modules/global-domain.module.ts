import { Module } from '@nestjs/common';
import { StaffModule } from './staff/staff.module';
import { InstructorModule } from './instructor/instructor.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [StaffModule, InstructorModule, AuthModule],
  exports: [StaffModule, InstructorModule, AuthModule],
})
export class GlobalDomainModule {}

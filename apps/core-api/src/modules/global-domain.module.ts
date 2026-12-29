import { Module } from '@nestjs/common';
import { StaffModule } from './staff/staff.module';
import { InstructorModule } from './instructor/instructor.module';
import { AuthModule } from './auth/auth.module';
import { CustomerModule } from './customer/customer.module';
import { HomeModule } from './home/home.module';

@Module({
  imports: [StaffModule, InstructorModule, AuthModule, CustomerModule, HomeModule],
  exports: [StaffModule, InstructorModule, AuthModule, CustomerModule],
})
export class GlobalDomainModule {}

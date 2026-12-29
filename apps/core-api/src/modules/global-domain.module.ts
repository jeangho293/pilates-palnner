import { Module } from '@nestjs/common';
import { StaffModule } from './staff/staff.module';
import { InstructorModule } from './instructor/instructor.module';
import { AuthModule } from './auth/auth.module';
import { CustomerModule } from './customer/customer.module';
import { HomeModule } from './home/home.module';
import { MembershipProductModule } from './membership-product/membership-product.module';
import { ClassSessionModule } from './class-session/class-session.module';
import { MemberModule } from './member/member.module';
import { ConsultationModule } from './consultation/consultation.module';

@Module({
  imports: [
    StaffModule,
    InstructorModule,
    AuthModule,
    CustomerModule,
    HomeModule,
    MembershipProductModule,
    ClassSessionModule,
    MemberModule,
    ConsultationModule,
  ],
  exports: [StaffModule, InstructorModule, AuthModule, CustomerModule],
})
export class GlobalDomainModule {}

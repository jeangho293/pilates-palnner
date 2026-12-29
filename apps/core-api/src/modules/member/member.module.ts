import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { MembershipProductModule } from '@modules/membership-product/membership-product.module';
import {
  MemberRepository,
  MembershipAdjustmentRepository,
  MembershipRepository,
} from './infrastructure/member.repository';
import { MemberService } from './application/member.service';
import { MemberController } from './presentation/member.controller';

@Module({
  imports: [StaffModule, MembershipProductModule],
  controllers: [MemberController],
  providers: [MemberRepository, MembershipRepository, MembershipAdjustmentRepository, MemberService],
  exports: [MemberService, MemberRepository, MembershipRepository],
})
export class MemberModule {}

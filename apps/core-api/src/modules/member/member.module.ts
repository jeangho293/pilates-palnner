import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { MembershipProductModule } from '@modules/membership-product/membership-product.module';
import {
  MemberRepository,
  MembershipAdjustmentRepository,
  MembershipRepository,
} from './infrastructure/member.repository';
import { MemberService } from './application/member.service';
import { MembershipHoldingRepository } from './infrastructure/membership-holding.repository';
import { MemberController } from './presentation/member.controller';

@Module({
  imports: [StaffModule, MembershipProductModule],
  controllers: [MemberController],
  providers: [
    MemberRepository,
    MembershipRepository,
    MembershipAdjustmentRepository,
    MembershipHoldingRepository,
    MemberService,
  ],
  exports: [MemberService, MemberRepository, MembershipRepository, MembershipHoldingRepository],
})
export class MemberModule {}

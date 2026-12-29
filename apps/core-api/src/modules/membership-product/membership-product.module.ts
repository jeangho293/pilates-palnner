import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { MembershipProductRepository } from './infrastructure/membership-product.repository';
import { MembershipProductService } from './application/membership-product.service';
import { MembershipProductController } from './presentation/membership-product.controller';

@Module({
  imports: [StaffModule],
  controllers: [MembershipProductController],
  providers: [MembershipProductRepository, MembershipProductService],
  exports: [MembershipProductRepository, MembershipProductService],
})
export class MembershipProductModule {}

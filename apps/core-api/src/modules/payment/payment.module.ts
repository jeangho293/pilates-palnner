import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { MemberModule } from '@modules/member/member.module';
import { MembershipProductModule } from '@modules/membership-product/membership-product.module';
import { PaymentRepository } from './infrastructure/payment.repository';
import { MockPaymentGateway, PaymentGateway } from './infrastructure/payment-gateway';
import { PaymentService } from './application/payment.service';
import { PaymentController } from './presentation/payment.controller';

@Module({
  imports: [StaffModule, MemberModule, MembershipProductModule],
  controllers: [PaymentController],
  providers: [PaymentRepository, PaymentService, { provide: PaymentGateway, useClass: MockPaymentGateway }],
  exports: [PaymentService],
})
export class PaymentModule {}

import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { ClassSessionModule } from '@modules/class-session/class-session.module';
import { MemberModule } from '@modules/member/member.module';
import { PaymentModule } from '@modules/payment/payment.module';
import { CustomerModule } from '@modules/customer/customer.module';
import { CustomerConsultationService } from './application/customer-consultation.service';
import { CustomerConsultationController } from './presentation/customer-consultation.controller';
import {
  ConsultationNoteRepository,
  ConsultationRepository,
  ConsultationStageHistoryRepository,
} from './infrastructure/consultation.repository';
import { ConsultationService } from './application/consultation.service';
import { ConsultationController } from './presentation/consultation.controller';

@Module({
  // NOTE: CustomerAuthGuard가 CustomerRepository를 쓴다.
  imports: [StaffModule, ClassSessionModule, MemberModule, PaymentModule, CustomerModule],
  controllers: [ConsultationController, CustomerConsultationController],
  providers: [
    ConsultationRepository,
    ConsultationNoteRepository,
    ConsultationStageHistoryRepository,
    ConsultationService,
    CustomerConsultationService,
  ],
  exports: [ConsultationService],
})
export class ConsultationModule {}

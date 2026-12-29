import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { ClassSessionModule } from '@modules/class-session/class-session.module';
import { MemberModule } from '@modules/member/member.module';
import { PaymentModule } from '@modules/payment/payment.module';
import {
  ConsultationNoteRepository,
  ConsultationRepository,
  ConsultationStageHistoryRepository,
} from './infrastructure/consultation.repository';
import { ConsultationService } from './application/consultation.service';
import { ConsultationController } from './presentation/consultation.controller';

@Module({
  imports: [StaffModule, ClassSessionModule, MemberModule, PaymentModule],
  controllers: [ConsultationController],
  providers: [
    ConsultationRepository,
    ConsultationNoteRepository,
    ConsultationStageHistoryRepository,
    ConsultationService,
  ],
  exports: [ConsultationService],
})
export class ConsultationModule {}

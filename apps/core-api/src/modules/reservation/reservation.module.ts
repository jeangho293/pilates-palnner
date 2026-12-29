import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { ClassSessionModule } from '@modules/class-session/class-session.module';
import { MemberModule } from '@modules/member/member.module';
import { CenterSettingModule } from '@modules/center-setting/center-setting.module';
import { AttendanceCorrectionRepository, ReservationRepository } from './infrastructure/reservation.repository';
import { ReservationService } from './application/reservation.service';
import { AbsentCloser } from './application/absent-closer';
import { ReservationController } from './presentation/reservation.controller';

@Module({
  imports: [StaffModule, ClassSessionModule, MemberModule, CenterSettingModule],
  controllers: [ReservationController],
  providers: [ReservationRepository, AttendanceCorrectionRepository, ReservationService, AbsentCloser],
  exports: [ReservationService, ReservationRepository],
})
export class ReservationModule {}

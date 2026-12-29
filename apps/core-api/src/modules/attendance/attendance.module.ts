import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { AttendanceQrController } from './presentation/attendance-qr.controller';

@Module({
  imports: [StaffModule],
  controllers: [AttendanceQrController],
})
export class AttendanceModule {}

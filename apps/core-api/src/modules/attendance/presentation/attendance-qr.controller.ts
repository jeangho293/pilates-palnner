import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { today } from '@libs/date';
import { createAttendanceToken } from '@libs/attendance';
import { ConfigsService } from '@configs';
import { StaffRole } from '@modules/staff/domain/staff.entity';

/** 출석 QR (관리자 전용) — 센터 태블릿에 띄워 두는 오늘의 체크인 QR */
@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/attendance-qr')
export class AttendanceQrController {
  constructor(private readonly configsService: ConfigsService) {}

  @Get()
  retrieve() {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const date = today();
    const token = createAttendanceToken(date, this.configsService.jwt.secret);

    // 4. Send response — QR에는 고객 웹 체크인 경로를 담는다
    return { data: { date, token, checkInPath: `/check-in?date=${date}&token=${token}` } };
  }
}

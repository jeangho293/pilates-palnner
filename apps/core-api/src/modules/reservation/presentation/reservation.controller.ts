import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { ReservationService } from '../application/reservation.service';
import { AttendanceCorrectDto, ReservationCancelDto, ReservationCreateDto } from './dto';

class AvailableMembershipQueryDto {
  @Type(() => Number)
  @IsInt()
  classSessionId: number;
}

/**
 * 예약 명단·대리 예약·출석 보정. 명단·보정은 강사도(자기 수업만), 대리 예약·취소는 관리자만.
 */
@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins')
export class ReservationController {
  constructor(
    private readonly context: Context,
    private readonly reservationService: ReservationService
  ) {}

  @Get('class-sessions/:id/roster')
  @Roles(StaffRole.ADMIN, StaffRole.INSTRUCTOR)
  async roster(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.reservationService.roster({ staff, sessionId: id });

    // 4. Send response
    return { data };
  }

  @Post('class-sessions/:id/reservations')
  async reserve(@Param('id', ParseIntPipe) id: number, @Body() body: ReservationCreateDto) {
    // 1. Destructure body, params, query
    const { memberId, membershipId } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.reservationService.reserve({ staff, sessionId: id, memberId, membershipId });

    // 4. Send response
    return { data };
  }

  @Get('members/:id/available-memberships')
  async availableMemberships(@Param('id', ParseIntPipe) id: number, @Query() query: AvailableMembershipQueryDto) {
    // 1. Destructure body, params, query
    const { classSessionId } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.reservationService.availableMemberships({ memberId: id, sessionId: classSessionId });

    // 4. Send response
    return { data };
  }

  @Put('reservations/:id/cancel')
  async cancel(@Param('id', ParseIntPipe) id: number, @Body() body: ReservationCancelDto) {
    // 1. Destructure body, params, query
    const { restoreCount } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.reservationService.cancel({ staff, id, restoreCount });

    // 4. Send response
    return { data };
  }

  @Put('reservations/:id/attendance')
  @Roles(StaffRole.ADMIN, StaffRole.INSTRUCTOR)
  async correctAttendance(@Param('id', ParseIntPipe) id: number, @Body() body: AttendanceCorrectDto) {
    // 1. Destructure body, params, query
    const { status, reason } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.reservationService.correctAttendance({ staff, id, status, reason });

    // 4. Send response
    return { data };
  }
}

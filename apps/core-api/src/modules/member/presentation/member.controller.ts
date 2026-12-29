import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { MemberService } from '../application/member.service';
import { MemberMemoDto, MemberQueryDto, MembershipAdjustDto, MembershipHoldDto } from './dto';

/**
 * 회원·회원권 (관리자 전용). 회원은 상담 CRM의 등록 완료 처리로 만들어진다.
 */
@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins')
export class MemberController {
  constructor(
    private readonly context: Context,
    private readonly memberService: MemberService
  ) {}

  @Get('members/search')
  async search(@Query() query: MemberQueryDto) {
    // 1. Destructure body, params, query
    const { keyword, status, ...options } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.memberService.search({ keyword, status }, options);

    // 4. Send response
    return { data };
  }

  @Get('members/:id')
  async retrieve(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.memberService.retrieve({ id });

    // 4. Send response
    return { data };
  }

  @Put('members/:id/memo')
  async changeMemo(@Param('id', ParseIntPipe) id: number, @Body() body: MemberMemoDto) {
    // 1. Destructure body, params, query
    const { memo } = body;

    // 2. Get context
    // 3. Get result
    await this.memberService.changeMemo({ id, memo });

    // 4. Send response
    return { data: {} };
  }

  @Put('memberships/:id/adjust')
  async adjust(@Param('id', ParseIntPipe) id: number, @Body() body: MembershipAdjustDto) {
    // 1. Destructure body, params, query
    const { delta, reason } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.memberService.adjustMembership({ staff, id, delta, reason });

    // 4. Send response
    return { data };
  }

  @Post('memberships/:id/holdings')
  async hold(@Param('id', ParseIntPipe) id: number, @Body() body: MembershipHoldDto) {
    // 1. Destructure body, params, query
    const { startedOn, days, reason } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.memberService.holdMembership({ staff, id, startedOn, days, reason });

    // 4. Send response
    return { data };
  }

  @Put('membership-holdings/:id/release')
  async release(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.memberService.releaseHolding({ staff, holdingId: id });

    // 4. Send response
    return { data };
  }
}

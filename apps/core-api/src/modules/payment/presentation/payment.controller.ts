import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { PaymentService } from '../application/payment.service';
import { PaymentQueryDto, PaymentRefundDto } from './dto';

/** 결제 내역·환불 (관리자 전용) */
@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/payments')
export class PaymentController {
  constructor(
    private readonly context: Context,
    private readonly paymentService: PaymentService
  ) {}

  @Get('search')
  async search(@Query() query: PaymentQueryDto) {
    // 1. Destructure body, params, query
    const { keyword, status, method, ...options } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.paymentService.search({ keyword, status, method }, options);

    // 4. Send response
    return { data };
  }

  @Get(':id')
  async retrieve(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.paymentService.retrieve({ id });

    // 4. Send response
    return { data };
  }

  @Post(':id/refund')
  async refund(@Param('id', ParseIntPipe) id: number, @Body() body: PaymentRefundDto) {
    // 1. Destructure body, params, query
    const { reason } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.paymentService.refund({ staff, id, reason });

    // 4. Send response
    return { data };
  }
}

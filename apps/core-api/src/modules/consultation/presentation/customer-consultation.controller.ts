import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CustomerAuthGuard } from '@libs/guards';
import { Context, ContextKey } from '@libs/context';
import { Customer } from '@modules/customer/domain/customer.entity';
import { CustomerConsultationService } from '../application/customer-consultation.service';
import { CustomerConsultationCreateDto } from './dto';

/** 고객 웹 — 내 상담 신청 */
@UseGuards(CustomerAuthGuard)
@Controller('customers/me/consultations')
export class CustomerConsultationController {
  constructor(
    private readonly context: Context,
    private readonly customerConsultationService: CustomerConsultationService
  ) {}

  @Post()
  async create(@Body() body: CustomerConsultationCreateDto) {
    // 1. Destructure body, params, query
    const { desiredClassType, desiredTimeSlot, leadSource, inquiry } = body;

    // 2. Get context
    const customer = this.context.get<Customer>(ContextKey.CUSTOMER);

    // 3. Get result
    const data = await this.customerConsultationService.create({
      customer,
      desiredClassType,
      desiredTimeSlot,
      leadSource,
      inquiry,
    });

    // 4. Send response
    return { data };
  }

  @Get('current')
  async current() {
    // 1. Destructure body, params, query
    // 2. Get context
    const customer = this.context.get<Customer>(ContextKey.CUSTOMER);

    // 3. Get result
    const data = await this.customerConsultationService.current({ customer });

    // 4. Send response
    return { data };
  }
}

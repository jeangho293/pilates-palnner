import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { StaffRole } from '@modules/staff/domain/staff.entity';
import { MembershipProductService } from '../application/membership-product.service';
import { MembershipProductCreateDto, MembershipProductQueryDto } from './dto';

@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/membership-products')
export class MembershipProductController {
  constructor(private readonly membershipProductService: MembershipProductService) {}

  @Get()
  async list(@Query() query: MembershipProductQueryDto) {
    // 1. Destructure body, params, query
    const { status, ...options } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.membershipProductService.list({ status }, options);

    // 4. Send response
    return { data };
  }

  @Post()
  async create(@Body() body: MembershipProductCreateDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.membershipProductService.create(body);

    // 4. Send response
    return { data };
  }

  @Put(':id/stop')
  async stopSale(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    await this.membershipProductService.stopSale({ id });

    // 4. Send response
    return { data: {} };
  }

  @Put(':id/resume')
  async resumeSale(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    await this.membershipProductService.resumeSale({ id });

    // 4. Send response
    return { data: {} };
  }
}

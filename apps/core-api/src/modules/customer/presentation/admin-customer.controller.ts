import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { StaffRole } from '@modules/staff/domain/staff.entity';
import { AdminCustomerService } from '../application/admin-customer.service';
import { AdminCustomerQueryDto } from './dto';

/**
 * 고객 조회 (관리자 전용). 백오피스는 고객을 조회만 하므로 수정·삭제 API는 두지 않는다.
 */
@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/customers')
export class AdminCustomerController {
  constructor(private readonly adminCustomerService: AdminCustomerService) {}

  @Get('search')
  async search(@Query() query: AdminCustomerQueryDto) {
    // 1. Destructure body, params, query
    const { keyword, joined, ...options } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.adminCustomerService.search({ keyword, joined }, options);

    // 4. Send response
    return { data };
  }

  @Get(':id')
  async retrieve(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminCustomerService.retrieve({ id });

    // 4. Send response
    return { data };
  }

  @Get(':id/phone')
  async retrievePhoneNumber(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminCustomerService.retrievePhoneNumber({ id });

    // 4. Send response
    return { data };
  }
}

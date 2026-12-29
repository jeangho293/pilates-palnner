import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { HomeService } from '../application/home.service';

@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN, StaffRole.INSTRUCTOR)
@Controller('admins/home')
export class HomeController {
  constructor(
    private readonly context: Context,
    private readonly homeService: HomeService
  ) {}

  @Get('summary')
  async summary() {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.homeService.summary({ staff });

    // 4. Send response
    return { data };
  }
}

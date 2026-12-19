import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AdminAuthService } from '../applications/admin-auth.service';
import { AuthLoginDto, MeDto } from './dto';
import { AuthGuard } from '@libs/guards';
import { Context, ContextKey } from '@libs/context';
import type { Staff } from '@modules/staff/domain/staff.entity';

@Controller('admins/auth')
export class AdminAuthController {
  constructor(
    private readonly adminAuthService: AdminAuthService,
    private readonly context: Context
  ) {}

  @Post('login')
  async login(@Body() body: AuthLoginDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminAuthService.login(body);

    // 4. Send response
    return { data };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me() {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    // 4. Send response
    return { data: staff.toInstance(MeDto) };
  }
}

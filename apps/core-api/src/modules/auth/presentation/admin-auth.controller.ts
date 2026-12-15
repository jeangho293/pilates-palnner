import { Body, Controller, Post } from '@nestjs/common';
import { AdminAuthService } from '../applications/admin-auth.service';
import { AuthLoginDto } from './dto';

@Controller('admins/auth')
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post('login')
  async login(@Body() body: AuthLoginDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminAuthService.login(body);

    // 4. Send response
    return { data };
  }
}

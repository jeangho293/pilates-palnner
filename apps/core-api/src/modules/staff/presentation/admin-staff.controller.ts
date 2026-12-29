import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AdminStaffService } from '../application/admin-staff.service';
import {
  AdminStaffQueryDto,
  StaffChangeNameDto,
  StaffChangePasswordDto,
  StaffCreateDto,
  StaffResetPasswordDto,
} from './dto';
import { Context, ContextKey } from '@libs/context';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Staff, StaffRole } from '../domain/staff.entity';

@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/staffs')
export class AdminStaffController {
  constructor(
    private readonly context: Context,
    private readonly adminStaffService: AdminStaffService
  ) {}

  @Post()
  async create(@Body() body: StaffCreateDto) {
    // 1. Destructure body, params, query
    // 2. Get context

    // 3. Get result
    await this.adminStaffService.create({ ...body });

    // 4. Send response
    return { data: {} };
  }

  @Get()
  async list() {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminStaffService.list();

    // 4. Send response
    return { data };
  }

  @Get('search')
  async search(@Query() query: AdminStaffQueryDto) {
    // 1. Destructure body, params, query
    const { statuses, keyword, ...options } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.adminStaffService.search({ statuses, keyword }, options);

    // 4. Send response
    return { data };
  }

  @Put('me/name')
  @Roles(StaffRole.INSTRUCTOR, StaffRole.ADMIN)
  async updateMeName(@Body() body: StaffChangeNameDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    await this.adminStaffService.changeName({ staff, id: staff.id, name: body.name });

    // 4. Send response
    return { data: {} };
  }

  @Put('me/password')
  @Roles(StaffRole.INSTRUCTOR, StaffRole.ADMIN)
  async updateMePassword(@Body() body: StaffChangePasswordDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    await this.adminStaffService.changePassword({ staff, ...body });

    // 4. Send response
    return { data: {} };
  }

  @Get(':id')
  async retrieve(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminStaffService.retrieve({ id });

    // 4. Send response
    return { data };
  }

  @Put(':id/name')
  async changeName(@Param('id', ParseIntPipe) id: number, @Body() body: StaffChangeNameDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    await this.adminStaffService.changeName({ id, name: body.name });

    // 4. Send response
    return { data: {} };
  }

  @Put(':id/exit')
  async exit(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    await this.adminStaffService.exit({ staff, id });

    // 4. Send response
    return { data: {} };
  }

  @Put(':id/reinstate')
  async reinstate(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    await this.adminStaffService.reinstate({ id });

    // 4. Send response
    return { data: {} };
  }

  @Put(':id/password')
  async resetPassword(@Param('id', ParseIntPipe) id: number, @Body() body: StaffResetPasswordDto) {
    // 1. Destructure body, params, query
    const { password } = body;

    // 2. Get context
    // 3. Get result
    await this.adminStaffService.resetPassword({ id, password });

    // 4. Send response
    return { data: {} };
  }
}

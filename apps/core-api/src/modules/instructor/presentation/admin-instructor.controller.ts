import { Body, Controller, Get, Param, ParseIntPipe, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { AdminInstructorService } from '../application/admin-instructor.service';
import {
  AdminInstructorQueryDto,
  AdminInstructorUpdateDto,
  InstructorChangePublicDto,
  InstructorProfileUpdateDto,
} from './dto';

@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/instructors')
export class AdminInstructorController {
  constructor(
    private readonly context: Context,
    private readonly adminInstructorService: AdminInstructorService
  ) {}

  @Get('search')
  async search(@Query() query: AdminInstructorQueryDto) {
    // 1. Destructure body, params, query
    const { keyword, isPublic, ...options } = query;

    // 2. Get context
    // 3. Get result
    const data = await this.adminInstructorService.search({ keyword, isPublic }, options);

    // 4. Send response
    return { data };
  }

  @Get('me')
  @Roles(StaffRole.INSTRUCTOR)
  async retrieveMine() {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.adminInstructorService.retrieveMine({ staff });

    // 4. Send response
    return { data };
  }

  @Put('me')
  @Roles(StaffRole.INSTRUCTOR)
  async updateMine(@Body() body: InstructorProfileUpdateDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    await this.adminInstructorService.updateMine({ staff, ...body });

    // 4. Send response
    return { data: {} };
  }

  @Get(':id')
  async retrieve(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.adminInstructorService.retrieve({ id });

    // 4. Send response
    return { data };
  }

  @Put(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: AdminInstructorUpdateDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    await this.adminInstructorService.update({ id, ...body });

    // 4. Send response
    return { data: {} };
  }

  @Put(':id/public')
  async changePublicStatus(@Param('id', ParseIntPipe) id: number, @Body() body: InstructorChangePublicDto) {
    // 1. Destructure body, params, query
    const { isPublic } = body;

    // 2. Get context
    // 3. Get result
    await this.adminInstructorService.changePublicStatus({ id, isPublic });

    // 4. Send response
    return { data: {} };
  }
}

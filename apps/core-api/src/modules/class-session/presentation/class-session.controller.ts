import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { ClassSessionService } from '../application/class-session.service';
import {
  ClassSessionCancelDto,
  ClassSessionChangeInstructorDto,
  ClassSessionCreateDto,
  ClassSessionQueryDto,
} from './dto';

/**
 * 시간표. 조회는 관리자·강사(자기 수업만), 생성·변경·취소는 관리자만.
 */
@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/class-sessions')
export class ClassSessionController {
  constructor(
    private readonly context: Context,
    private readonly classSessionService: ClassSessionService
  ) {}

  @Get()
  @Roles(StaffRole.ADMIN, StaffRole.INSTRUCTOR)
  async list(@Query() query: ClassSessionQueryDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.classSessionService.list({ staff, ...query });

    // 4. Send response
    return { data };
  }

  @Post()
  async create(@Body() body: ClassSessionCreateDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.classSessionService.create({ staff, ...body });

    // 4. Send response
    return { data };
  }

  @Get(':id')
  @Roles(StaffRole.ADMIN, StaffRole.INSTRUCTOR)
  async retrieve(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.classSessionService.retrieve({ staff, id });

    // 4. Send response
    return { data };
  }

  @Put(':id/instructor')
  async changeInstructor(@Param('id', ParseIntPipe) id: number, @Body() body: ClassSessionChangeInstructorDto) {
    // 1. Destructure body, params, query
    const { instructorId } = body;

    // 2. Get context
    // 3. Get result
    await this.classSessionService.changeInstructor({ id, instructorId });

    // 4. Send response
    return { data: {} };
  }

  @Put(':id/cancel')
  async cancel(@Param('id', ParseIntPipe) id: number, @Body() body: ClassSessionCancelDto) {
    // 1. Destructure body, params, query
    const { reason } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.classSessionService.cancel({ staff, id, reason });

    // 4. Send response
    return { data };
  }
}

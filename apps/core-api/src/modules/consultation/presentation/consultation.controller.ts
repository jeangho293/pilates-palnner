import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { ConsultationService } from '../application/consultation.service';
import {
  ConsultationAssigneeDto,
  ConsultationBoardQueryDto,
  ConsultationCreateDto,
  ConsultationNoteDto,
  ConsultationStageDto,
  ConsultationTrialSessionDto,
} from './dto';

/** 상담 CRM (관리자 전용) */
@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/consultations')
export class ConsultationController {
  constructor(
    private readonly context: Context,
    private readonly consultationService: ConsultationService
  ) {}

  @Get('board')
  async board(@Query() query: ConsultationBoardQueryDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.consultationService.board(query);

    // 4. Send response
    return { data };
  }

  @Post()
  async create(@Body() body: ConsultationCreateDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.consultationService.createByPhone({ staff, ...body });

    // 4. Send response
    return { data };
  }

  @Get(':id')
  async retrieve(@Param('id', ParseIntPipe) id: number) {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.consultationService.retrieve({ id });

    // 4. Send response
    return { data };
  }

  @Put(':id/stage')
  async changeStage(@Param('id', ParseIntPipe) id: number, @Body() body: ConsultationStageDto) {
    // 1. Destructure body, params, query
    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.consultationService.changeStage({ staff, id, ...body });

    // 4. Send response
    return { data };
  }

  @Put(':id/assignee')
  async changeAssignee(@Param('id', ParseIntPipe) id: number, @Body() body: ConsultationAssigneeDto) {
    // 1. Destructure body, params, query
    const { assigneeId } = body;

    // 2. Get context
    // 3. Get result
    await this.consultationService.changeAssignee({ id, assigneeId: assigneeId ?? null });

    // 4. Send response
    return { data: {} };
  }

  @Put(':id/trial-session')
  async changeTrialSession(@Param('id', ParseIntPipe) id: number, @Body() body: ConsultationTrialSessionDto) {
    // 1. Destructure body, params, query
    const { trialSessionId } = body;

    // 2. Get context
    // 3. Get result
    await this.consultationService.changeTrialSession({ id, trialSessionId });

    // 4. Send response
    return { data: {} };
  }

  @Post(':id/notes')
  async addNote(@Param('id', ParseIntPipe) id: number, @Body() body: ConsultationNoteDto) {
    // 1. Destructure body, params, query
    const { content } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    const data = await this.consultationService.addNote({ staff, id, content });

    // 4. Send response
    return { data };
  }
}

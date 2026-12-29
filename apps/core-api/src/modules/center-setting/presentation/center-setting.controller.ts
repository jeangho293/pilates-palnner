import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { IsInt, Max, Min } from 'class-validator';
import { AuthGuard } from '@libs/guards';
import { Roles } from '@libs/decorators';
import { Context, ContextKey } from '@libs/context';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { CenterSettingService } from '../application/center-setting.service';

export class CenterSettingUpdateDto {
  /** 수업 시작 몇 시간 전까지 취소해야 횟수가 돌아오는지 (0~72) */
  @IsInt()
  @Min(0)
  @Max(72, { message: '취소 마감은 72시간 이내로 정하세요.' })
  cancelDeadlineHours: number;
}

/** 센터 설정 (관리자 전용) */
@UseGuards(AuthGuard)
@Roles(StaffRole.ADMIN)
@Controller('admins/settings')
export class CenterSettingController {
  constructor(
    private readonly context: Context,
    private readonly centerSettingService: CenterSettingService
  ) {}

  @Get()
  async retrieve() {
    // 1. Destructure body, params, query
    // 2. Get context
    // 3. Get result
    const data = await this.centerSettingService.retrieve();

    // 4. Send response
    return { data };
  }

  @Put()
  async update(@Body() body: CenterSettingUpdateDto) {
    // 1. Destructure body, params, query
    const { cancelDeadlineHours } = body;

    // 2. Get context
    const staff = this.context.get<Staff>(ContextKey.STAFF);

    // 3. Get result
    await this.centerSettingService.update({ staff, cancelDeadlineHours });

    // 4. Send response
    return { data: {} };
  }
}

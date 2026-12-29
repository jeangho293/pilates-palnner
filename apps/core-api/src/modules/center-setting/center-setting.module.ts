import { Module } from '@nestjs/common';
import { StaffModule } from '@modules/staff/staff.module';
import { CenterSettingRepository } from './infrastructure/center-setting.repository';
import { CenterSettingService } from './application/center-setting.service';
import { CenterSettingController } from './presentation/center-setting.controller';

@Module({
  imports: [StaffModule],
  controllers: [CenterSettingController],
  providers: [CenterSettingRepository, CenterSettingService],
  exports: [CenterSettingService],
})
export class CenterSettingModule {}

import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { Staff } from '@modules/staff/domain/staff.entity';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { CenterSetting } from '../domain/center-setting.entity';
import { CenterSettingRepository } from '../infrastructure/center-setting.repository';

@Injectable()
export class CenterSettingService extends DddService {
  constructor(
    private readonly centerSettingRepository: CenterSettingRepository,
    private readonly staffRepository: StaffRepository
  ) {
    super();
  }

  /** 저장된 설정이 없으면 기본값(취소 마감 3시간)을 쓴다 */
  async get() {
    return (await this.centerSettingRepository.findOne()) ?? CenterSetting.default();
  }

  async retrieve() {
    const setting = await this.get();
    const [updatedBy] = setting.updatedById ? await this.staffRepository.find({ ids: [setting.updatedById] }) : [];

    return {
      cancelDeadlineHours: setting.cancelDeadlineHours,
      updatedBy: updatedBy ? { id: updatedBy.id, name: updatedBy.name } : null,
      updatedAt: setting.id ? setting.updatedAt : null,
    };
  }

  async update({ staff, cancelDeadlineHours }: { staff: Staff; cancelDeadlineHours: number }) {
    const setting = await this.get();

    setting.changeCancelDeadline({ hours: cancelDeadlineHours, staffId: staff.id });

    await this.centerSettingRepository.save([setting]);
  }
}

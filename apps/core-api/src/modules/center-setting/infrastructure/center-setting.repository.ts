import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { CenterSetting } from '../domain/center-setting.entity';

@Injectable()
export class CenterSettingRepository extends DddRepository<CenterSetting> {
  entityClass = CenterSetting;

  async findOne() {
    const [setting] = await this.entityManager.find(this.entityClass, { order: { id: 'ASC' }, take: 1 });
    return setting ?? null;
  }
}

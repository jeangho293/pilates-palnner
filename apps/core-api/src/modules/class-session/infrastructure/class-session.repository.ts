import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { ClassType } from '@libs/enums';
import { checkInValue, stripUndefined } from '@libs/utils';
import { ClassSession, ClassSessionStatus } from '../domain/class-session.entity';

@Injectable()
export class ClassSessionRepository extends DddRepository<ClassSession> {
  entityClass = ClassSession;

  async find(conditions: { ids?: number[] }) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({ id: checkInValue(conditions.ids) }),
    });
  }

  /**
   * 기간 [from, to) 안에 시작하는 수업 일정 (시작 시각순).
   */
  async findInRange(conditions: { from: string; to: string; instructorId?: number; classType?: ClassType }) {
    const query = this.createQueryBuilder('session')
      .where('session.startedOn >= :from AND session.startedOn < :to', { from: conditions.from, to: conditions.to })
      .orderBy('session.startedOn', 'ASC')
      .addOrderBy('session.id', 'ASC');

    if (conditions.instructorId) {
      query.andWhere('session.instructorId = :instructorId', { instructorId: conditions.instructorId });
    }

    if (conditions.classType) {
      query.andWhere('session.classType = :classType', { classType: conditions.classType });
    }

    return query.getMany();
  }

  /**
   * 같은 강사의 예정 수업 중 [startedOn, endedOn)과 겹치는 것 (excludeId는 제외).
   */
  async findOverlapping(conditions: { instructorId: number; startedOn: string; endedOn: string; excludeId?: number }) {
    const query = this.createQueryBuilder('session')
      .where('session.instructorId = :instructorId', { instructorId: conditions.instructorId })
      .andWhere('session.status = :status', { status: ClassSessionStatus.SCHEDULED })
      .andWhere('session.startedOn < :endedOn AND session.endedOn > :startedOn', {
        startedOn: conditions.startedOn,
        endedOn: conditions.endedOn,
      })
      .orderBy('session.startedOn', 'ASC');

    if (conditions.excludeId) {
      query.andWhere('session.id != :excludeId', { excludeId: conditions.excludeId });
    }

    return query.getMany();
  }
}

import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { checkInValue, stripUndefined } from '@libs/utils';
import { MembershipHolding } from '../domain/membership-holding.entity';

@Injectable()
export class MembershipHoldingRepository extends DddRepository<MembershipHolding> {
  entityClass = MembershipHolding;

  async find(conditions: { ids?: number[]; membershipIds?: number[] }) {
    if (conditions.membershipIds && !conditions.membershipIds.length) {
      return [];
    }

    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({ id: checkInValue(conditions.ids), membershipId: checkInValue(conditions.membershipIds) }),
      order: { startedOn: 'DESC', id: 'DESC' },
    });
  }

  /** 홀딩하려는 기간에 잡혀 있는 '예약됨' 예약 수 (예약 모듈과의 순환 의존을 피해 테이블을 직접 센다) */
  async countReservedInPeriod(membershipId: number, startedOn: string, endedOn: string) {
    const [row] = await this.entityManager.query<{ n: string }[]>(
      `SELECT COUNT(*) AS n FROM reservation r JOIN class_session s ON s.id = r.classSessionId
        WHERE r.membershipId = ? AND r.status = 'reserved' AND LEFT(s.startedOn, 10) BETWEEN ? AND ?`,
      [membershipId, startedOn, endedOn]
    );

    return Number(row?.n ?? 0);
  }
}

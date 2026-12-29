import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { checkInValue, PaginationOptions, stripUndefined } from '@libs/utils';
import { Member } from '../domain/member.entity';
import { Membership, MembershipStatus } from '../domain/membership.entity';
import { MembershipAdjustment } from '../domain/membership-adjustment.entity';

/** 정렬 키 → SQL 식 (allowlist) */
const SORT_COLUMNS: Record<string, string> = {
  name: 'member.name',
  registeredOn: 'member.registeredOn',
  remainingCount: 'current.remainingCount',
  expiredOn: 'current.expiredOn',
};

@Injectable()
export class MemberRepository extends DddRepository<Member> {
  entityClass = Member;

  async find(conditions: { ids?: number[]; customerId?: number }) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({ id: checkInValue(conditions.ids), customerId: conditions.customerId }),
    });
  }

  /**
   * 회원 목록. 각 회원의 '현재 회원권'은 가장 최근에 등록한 회원권이다.
   * status는 오늘 기준(만료일 경과 → expired, 잔여 0 → exhausted)으로 거른다.
   */
  async search(
    conditions: { keyword?: string; status?: MembershipStatus; today: string },
    options: PaginationOptions = {}
  ) {
    const query = this.entityManager
      .createQueryBuilder(Member, 'member')
      .leftJoin(
        Membership,
        'current',
        'current.memberId = member.id AND current.id = (SELECT MAX(m2.id) FROM membership m2 WHERE m2.memberId = member.id)'
      );

    const keyword = conditions.keyword?.trim();

    if (keyword) {
      const digits = keyword.replace(/[\s-]/g, '');

      if (/^\d+$/.test(digits)) {
        query.andWhere("REPLACE(member.phoneNumber, '-', '') LIKE :phone", { phone: `%${digits}` });
      } else {
        query.andWhere('member.name LIKE :name', { name: `%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%` });
      }
    }

    if (conditions.status) {
      query.andWhere(
        `(CASE WHEN current.id IS NULL THEN NULL
               WHEN current.status = 'refunded' THEN 'refunded'
               WHEN EXISTS (SELECT 1 FROM membership_holding h WHERE h.membershipId = current.id AND h.status = 'holding'
                             AND h.startedOn <= :today AND h.endedOn >= :today) THEN 'holding'
               WHEN current.expiredOn < :today THEN 'expired'
               WHEN current.remainingCount = 0 THEN 'exhausted'
               ELSE 'active' END) = :status`,
        { today: conditions.today, status: conditions.status }
      );
    }

    const total = await query.getCount();
    const sortColumn = SORT_COLUMNS[options.sort ?? ''] ?? 'member.id';

    query.orderBy(sortColumn, options.sort ? (options.order ?? 'ASC') : 'DESC').addOrderBy('member.id', 'DESC');

    const limit = options.limit ?? 10;
    const page = options.page ?? 1;
    const members = await query
      .offset((page - 1) * limit)
      .limit(limit)
      .getMany();

    return [members, total] as const;
  }

  /** 회원의 다가오는 '예약됨' 예약 (예약 모듈과의 순환 의존을 피해 테이블을 직접 읽는다) */
  async findUpcomingReservations(memberId: number, now: string) {
    const rows = await this.entityManager.query<
      { id: number; sessionId: number; title: string; startedOn: string; instructorName: string }[]
    >(
      `SELECT r.id, s.id AS sessionId, s.title, s.startedOn, i.name AS instructorName
         FROM reservation r JOIN class_session s ON s.id = r.classSessionId JOIN instructor i ON i.id = s.instructorId
        WHERE r.memberId = ? AND r.status = 'reserved' AND s.startedOn >= ?
        ORDER BY s.startedOn ASC LIMIT 20`,
      [memberId, now]
    );

    return rows.map((row) => ({ ...row, id: Number(row.id), sessionId: Number(row.sessionId) }));
  }

  /** 회원권별 결제 id (결제 모듈과의 순환 의존을 피해 테이블을 직접 읽는다) */
  async findPaymentIds(membershipIds: number[]) {
    const map = new Map<number, number>();

    if (!membershipIds.length) {
      return map;
    }

    const rows = await this.entityManager.query<{ id: number; membershipId: number }[]>(
      'SELECT id, membershipId FROM payment WHERE membershipId IN (?) ORDER BY id DESC',
      [membershipIds]
    );

    for (const row of rows) {
      if (!map.has(Number(row.membershipId))) map.set(Number(row.membershipId), Number(row.id));
    }

    return map;
  }
}

@Injectable()
export class MembershipRepository extends DddRepository<Membership> {
  entityClass = Membership;

  async find(conditions: { ids?: number[]; memberIds?: number[] }) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({ id: checkInValue(conditions.ids), memberId: checkInValue(conditions.memberIds) }),
      order: { id: 'DESC' },
    });
  }
}

@Injectable()
export class MembershipAdjustmentRepository extends DddRepository<MembershipAdjustment> {
  entityClass = MembershipAdjustment;

  async find(conditions: { membershipIds: number[] }) {
    if (!conditions.membershipIds.length) {
      return [];
    }

    return this.entityManager.find(this.entityClass, {
      where: { membershipId: checkInValue(conditions.membershipIds) },
      order: { id: 'DESC' },
    });
  }
}

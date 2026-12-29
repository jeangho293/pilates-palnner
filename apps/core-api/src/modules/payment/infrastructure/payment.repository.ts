import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { checkInValue, PaginationOptions, stripUndefined } from '@libs/utils';
import { Payment, PaymentMethod, PaymentStatus } from '../domain/payment.entity';

const SORT_COLUMNS: Record<string, string> = {
  paidOn: 'payment.paidOn',
  amount: 'payment.amount',
  createdAt: 'payment.createdAt',
};

@Injectable()
export class PaymentRepository extends DddRepository<Payment> {
  entityClass = Payment;

  async find(conditions: { ids?: number[]; membershipId?: number }) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({ id: checkInValue(conditions.ids), membershipId: conditions.membershipId }),
    });
  }

  async lock(id: number) {
    return this.entityManager.findOne(this.entityClass, { where: { id }, lock: { mode: 'pessimistic_write' } });
  }

  async search(
    conditions: { keyword?: string; status?: PaymentStatus; method?: PaymentMethod },
    options: PaginationOptions = {}
  ) {
    const query = this.createQueryBuilder('payment').leftJoin('member', 'member', 'member.id = payment.memberId');
    const keyword = conditions.keyword?.trim();

    if (keyword) {
      query.andWhere('(member.name LIKE :kw OR payment.orderId LIKE :kw)', {
        kw: `%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`,
      });
    }
    if (conditions.status) query.andWhere('payment.status = :status', { status: conditions.status });
    if (conditions.method) query.andWhere('payment.method = :method', { method: conditions.method });

    const total = await query.getCount();
    const sort = SORT_COLUMNS[options.sort ?? ''] ?? 'payment.id';
    query.orderBy(sort, options.sort ? (options.order ?? 'DESC') : 'DESC').addOrderBy('payment.id', 'DESC');

    const limit = options.limit ?? 10;
    const payments = await query
      .offset(((options.page ?? 1) - 1) * limit)
      .limit(limit)
      .getMany();

    return [payments, total] as const;
  }

  /** 환불된 회원권의 남은 '예약됨' 예약을 취소한다 (횟수는 돌려주지 않는다 — 회원권이 정리되므로) */
  async cancelReservationsOfMembership(membershipId: number, now: string, staffId: number) {
    const result = await this.entityManager.query<{ affectedRows: number }>(
      `UPDATE reservation SET status = 'canceled', cancelReason = 'refunded', countRestored = 0, canceledOn = ?, canceledById = ?
        WHERE membershipId = ? AND status = 'reserved'`,
      [now, staffId, membershipId]
    );
    return result.affectedRows ?? 0;
  }
}

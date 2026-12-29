import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { Context, ContextKey } from '@libs/context';
import { EntityManager } from 'typeorm';

/**
 * 수업을 취소할 때 그 수업의 '예약됨' 예약을 모두 취소하고 회원권 횟수를 돌려준다.
 * 예약 모듈이 시간표 모듈을 쓰므로, 순환 의존을 피하려고 테이블을 직접 갱신한다.
 * 수업 취소와 같은 트랜잭션(컨텍스트의 엔티티 매니저)에서 실행된다.
 */
@Injectable()
export class SessionReservationCleaner {
  constructor(
    @InjectEntityManager() private readonly defaultManager: EntityManager,
    private readonly context: Context
  ) {}

  private get manager() {
    return this.context.get<EntityManager>(ContextKey.ENTITY_MANAGER) || this.defaultManager;
  }

  async cancelAll({ sessionId, staffId, now }: { sessionId: number; staffId: number; now: string }) {
    // 회원 1명은 한 수업에 예약 하나만 있으므로 조인 갱신으로 정확히 1회씩 돌려준다
    await this.manager.query(
      `UPDATE membership m JOIN reservation r ON r.membershipId = m.id
          SET m.remainingCount = m.remainingCount + 1,
              m.status = IF(m.status = 'exhausted', 'active', m.status)
        WHERE r.classSessionId = ? AND r.status = 'reserved' AND m.status != 'refunded'`,
      [sessionId]
    );

    const result = await this.manager.query<{ affectedRows: number }>(
      `UPDATE reservation
          SET status = 'canceled', cancelReason = 'session_canceled', countRestored = 1, canceledOn = ?, canceledById = ?
        WHERE classSessionId = ? AND status = 'reserved'`,
      [now, staffId, sessionId]
    );

    return result.affectedRows ?? 0;
  }
}

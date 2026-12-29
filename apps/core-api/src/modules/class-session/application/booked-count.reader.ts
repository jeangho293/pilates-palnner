import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';

/**
 * 수업 일정별 배정 인원. MVP2에서는 상담 CRM의 체험 배정 수(이탈 제외)를 센다 (예약은 MVP3).
 * 상담 모듈이 시간표 모듈을 쓰므로, 순환 의존을 피하려고 테이블을 직접 집계한다.
 */
@Injectable()
export class BookedCountReader {
  constructor(@InjectEntityManager() private readonly entityManager: EntityManager) {}

  async count(sessionIds: number[]): Promise<Map<number, number>> {
    const counts = new Map(sessionIds.map((id) => [id, 0]));

    if (!sessionIds.length) {
      return counts;
    }

    const rows = await this.entityManager
      .createQueryBuilder()
      .select('c.trialSessionId', 'sessionId')
      .addSelect('COUNT(*)', 'booked')
      .from('consultation', 'c')
      .where('c.trialSessionId IN (:...sessionIds)', { sessionIds })
      .andWhere('c.stage != :dropped', { dropped: 'dropped' })
      .groupBy('c.trialSessionId')
      .getRawMany<{ sessionId: number; booked: string }>();

    for (const row of rows) {
      counts.set(Number(row.sessionId), Number(row.booked));
    }

    return counts;
  }
}

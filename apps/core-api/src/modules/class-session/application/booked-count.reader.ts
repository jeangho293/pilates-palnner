import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';

/**
 * 수업 일정별 배정 인원 = 예약(예약됨·출석·결석) + 상담 CRM 체험 배정(이탈 제외).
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

    const reserved = await this.entityManager
      .createQueryBuilder()
      .select('r.classSessionId', 'sessionId')
      .addSelect('COUNT(*)', 'booked')
      .from('reservation', 'r')
      .where('r.classSessionId IN (:...sessionIds)', { sessionIds })
      .andWhere('r.status IN (:...statuses)', { statuses: ['reserved', 'attended', 'absent'] })
      .groupBy('r.classSessionId')
      .getRawMany<{ sessionId: number; booked: string }>();

    for (const row of reserved) {
      const id = Number(row.sessionId);
      counts.set(id, (counts.get(id) ?? 0) + Number(row.booked));
    }

    return counts;
  }
}

import { Injectable } from '@nestjs/common';

/**
 * 수업 일정별 배정 인원. MVP2에서는 상담 CRM의 체험 수업 배정 수를 센다(예약은 MVP3).
 * 상담 모듈이 생기면 이 클래스를 그 집계로 바꾼다.
 */
@Injectable()
export class BookedCountReader {
  // eslint-disable-next-line @typescript-eslint/require-await
  async count(sessionIds: number[]): Promise<Map<number, number>> {
    return new Map(sessionIds.map((id) => [id, 0]));
  }
}

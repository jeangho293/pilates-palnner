import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ReservationService } from './reservation.service';

const INTERVAL_MS = 5 * 60 * 1000;

/**
 * 종료된 수업의 '예약됨'을 주기적으로 결석 정리한다 (5분마다).
 * 명단 조회·예약 취소 때도 해당 수업은 먼저 정리하므로 화면에는 늘 정리된 상태가 보인다.
 * 테스트에서는 돌리지 않는다.
 */
@Injectable()
export class AbsentCloser implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AbsentCloser.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly reservationService: ReservationService) {}

  onModuleInit() {
    if (process.env.NODE_ENV === 'test') {
      return;
    }

    this.timer = setInterval(() => void this.run(), INTERVAL_MS);
    this.timer.unref();
    void this.run();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async run() {
    try {
      const closed = await this.reservationService.closeFinished();
      if (closed) this.logger.log(`종료된 수업의 예약 ${closed}건을 결석으로 정리했습니다.`);
    } catch (error) {
      this.logger.error(`자동 결석 정리 실패: ${(error as Error).message}`);
    }
  }
}

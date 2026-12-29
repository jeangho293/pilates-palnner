import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class HoldingInvalidException extends DddException {
  constructor({ message }: { message: string }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'HOLDING_INVALID',
      clientMessage: message,
      serverMessage: message,
    });
  }
}

export class HoldingOverlapException extends DddException {
  constructor() {
    const message = '이미 홀딩이 걸린 기간과 겹칩니다.';
    super({
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'HOLDING_OVERLAP',
      clientMessage: message,
      serverMessage: message,
    });
  }
}

export class HoldingHasReservationsException extends DddException {
  constructor({ count }: { count: number }) {
    const message = `홀딩 기간에 예약이 ${count}건 있습니다. 예약을 먼저 취소하세요.`;
    super({
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'HOLDING_HAS_RESERVATIONS',
      clientMessage: message,
      serverMessage: message,
    });
  }
}

export class HoldingNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'HOLDING_NOT_FOUND',
      clientMessage: '존재하지 않는 홀딩입니다.',
      serverMessage: `홀딩 없음 id: ${id}`,
    });
  }
}

export class HoldingNotReleasableException extends DddException {
  constructor() {
    const message = '진행 중이거나 예정된 홀딩만 해제할 수 있습니다.';
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'HOLDING_NOT_RELEASABLE',
      clientMessage: message,
      serverMessage: message,
    });
  }
}

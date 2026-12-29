import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

const ex = (statusCode: HttpStatus, errorCode: string, clientMessage: string, serverMessage = clientMessage) => ({
  statusCode,
  errorCode,
  clientMessage,
  serverMessage,
});

export class ReservationNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super(
      ex(
        HttpStatus.NOT_FOUND,
        'RESERVATION_NOT_FOUND',
        '존재하지 않는 예약입니다.',
        `존재하지 않는 예약입니다. id: ${id}`
      )
    );
  }
}

export class ReservationNotCancelableException extends DddException {
  constructor({ id }: { id: number }) {
    super(
      ex(
        HttpStatus.BAD_REQUEST,
        'RESERVATION_NOT_CANCELABLE',
        '예약됨 상태인 예약만 취소할 수 있습니다.',
        `취소할 수 없는 예약. id: ${id}`
      )
    );
  }
}

export class ReservationInvalidAttendanceException extends DddException {
  constructor({ from, to }: { from: string; to: string }) {
    super(
      ex(
        HttpStatus.BAD_REQUEST,
        'RESERVATION_INVALID_ATTENDANCE',
        '이 예약은 그 상태로 보정할 수 없습니다.',
        `출석 보정 불가 ${from} → ${to}`
      )
    );
  }
}

export class SessionNotReservableException extends DddException {
  constructor() {
    super(ex(HttpStatus.CONFLICT, 'SESSION_NOT_RESERVABLE', '예약할 수 없는 수업입니다. (취소·종료된 수업)'));
  }
}

export class SessionFullException extends DddException {
  constructor() {
    super(ex(HttpStatus.CONFLICT, 'SESSION_FULL', '정원이 찬 수업입니다.'));
  }
}

export class AlreadyReservedException extends DddException {
  constructor() {
    super(ex(HttpStatus.CONFLICT, 'ALREADY_RESERVED', '이미 이 수업을 예약한 회원입니다.'));
  }
}

/**
 * 고른(또는 자동으로 고른) 회원권으로 예약할 수 없다. reason으로 이유를 구분한다.
 */
export class MembershipNotUsableException extends DddException {
  constructor({ reason }: { reason: MembershipUnusableReason }) {
    super(ex(HttpStatus.BAD_REQUEST, 'MEMBERSHIP_NOT_USABLE', UNUSABLE_MESSAGE[reason], `회원권 사용 불가: ${reason}`));
  }
}

export type MembershipUnusableReason =
  'none' | 'class_type' | 'period' | 'exhausted' | 'holding' | 'refunded' | 'other_member';

export const UNUSABLE_MESSAGE: Record<MembershipUnusableReason, string> = {
  none: '이 수업에 쓸 수 있는 회원권이 없습니다.',
  class_type: '수업 종류가 다른 회원권입니다.',
  period: '수업 날짜가 회원권 기간 밖입니다.',
  exhausted: '잔여 횟수가 없는 회원권입니다.',
  holding: '홀딩 중인 회원권으로는 예약할 수 없습니다.',
  refunded: '환불된 회원권으로는 예약할 수 없습니다.',
  other_member: '다른 회원의 회원권입니다.',
};

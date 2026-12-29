import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class MemberNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'MEMBER_NOT_FOUND',
      clientMessage: '존재하지 않는 회원입니다.',
      serverMessage: `존재하지 않는 회원입니다. id: ${id}`,
    });
  }
}

export class MembershipNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'MEMBERSHIP_NOT_FOUND',
      clientMessage: '존재하지 않는 회원권입니다.',
      serverMessage: `존재하지 않는 회원권입니다. id: ${id}`,
    });
  }
}

export class MembershipAdjustmentReasonRequiredException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MEMBERSHIP_ADJUSTMENT_REASON_REQUIRED',
      clientMessage: '조정 사유를 입력하세요.',
      serverMessage: '회원권 조정 사유가 없습니다.',
    });
  }
}

export class MembershipInvalidAdjustmentException extends DddException {
  constructor({ before, delta }: { before: number; delta: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MEMBERSHIP_INVALID_ADJUSTMENT',
      clientMessage: '잔여 횟수는 0회 아래로 줄일 수 없고, 0이 아닌 정수만큼 바꿀 수 있습니다.',
      serverMessage: `잘못된 회원권 조정. before: ${before}, delta: ${delta}`,
    });
  }
}

export * from './holding';

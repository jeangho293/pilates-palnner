import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class StaffNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'STAFF_NOT_FOUND',
      clientMessage: '존재하지 않는 직원입니다.',
      serverMessage: `존재하지 않는 직원입니다. id: ${id}`,
    });
  }
}

export class StaffAlreadyExistsException extends DddException {
  constructor({ email }: { email: string }) {
    super({
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'EMAIL_TAKEN',
      clientMessage: '이미 사용 중인 이메일입니다.',
      serverMessage: `이미 존재하는 직원입니다. email: ${email}`,
    });
  }
}

export class StaffNotFoundEmailException extends DddException {
  constructor({ email }: { email: string }) {
    super({
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'STAFF_CANT_LOGIN',
      clientMessage: '존재하지 않는 직원입니다.',
      serverMessage: `존재하지 않는 직원입니다. email: ${email}`,
    });
  }
}

export class NotCorrectPasswordException extends DddException {
  constructor({ email }: { email: string }) {
    super({
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'STAFF_CANT_LOGIN',
      clientMessage: '비밀번호가 일치하지 않습니다.',
      serverMessage: `비밀번호가 일치하지 않습니다. email: ${email}`,
    });
  }
}

export class StaffExitedException extends DddException {
  constructor({ email }: { email: string }) {
    super({
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'ACCOUNT_EXITED',
      clientMessage: '퇴사 처리된 계정입니다. 관리자에게 문의하세요.',
      serverMessage: `퇴사한 직원은 로그인할 수 없습니다. email: ${email}`,
    });
  }
}

export class InvalidCurrentPasswordException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'INVALID_CURRENT_PASSWORD',
      clientMessage: '현재 비밀번호가 올바르지 않습니다.',
      serverMessage: `현재 비밀번호가 일치하지 않습니다. staffId: ${id}`,
    });
  }
}

export class NotMatchedNewPasswordException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'NOT_MATCHED_NEW_PASSWORD',
      clientMessage: '새 비밀번호가 일치하지 않습니다.',
      serverMessage: '새 비밀번호가 일치하지 않습니다.',
    });
  }
}

export class CannotExitSelfException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CANNOT_EXIT_SELF',
      clientMessage: '자기 자신은 퇴사 처리할 수 없습니다.',
      serverMessage: `자기 자신은 퇴사 처리할 수 없습니다. staffId: ${id}`,
    });
  }
}

export class StaffAlreadyExitedException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'STAFF_ALREADY_EXITED',
      clientMessage: '이미 퇴사 처리된 직원입니다.',
      serverMessage: `이미 퇴사 처리된 직원입니다. staffId: ${id}`,
    });
  }
}

export class StaffNotExitedException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'STAFF_NOT_EXITED',
      clientMessage: '퇴사 처리된 직원만 복귀 처리할 수 있습니다.',
      serverMessage: `퇴사 처리된 직원만 복귀 처리할 수 있습니다. staffId: ${id}`,
    });
  }
}

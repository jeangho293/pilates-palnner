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

export class StaffRoleNotAllowedException extends DddException {
  constructor({ clientMessage, serverMessage }: { clientMessage: string; serverMessage: string }) {
    super({
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'STAFF_ROLE_NOT_ALLOWED',
      clientMessage,
      serverMessage,
    });
  }
}

export class StaffAlreadyExistsException extends DddException {
  constructor({ email }: { email: string }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'STAFF_ALREADY_EXISTS',
      clientMessage: '이미 등록된 직원입니다.',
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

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
      serverMessage: `이미 등록된 직원입니다. email: ${email}`,
    });
  }
}

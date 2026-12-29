import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class CustomerNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CUSTOMER_NOT_FOUND',
      clientMessage: '존재하지 않는 고객입니다.',
      serverMessage: `존재하지 않는 고객입니다. id: ${id}`,
    });
  }
}

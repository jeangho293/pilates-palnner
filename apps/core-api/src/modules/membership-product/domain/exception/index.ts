import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class MembershipProductNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'MEMBERSHIP_PRODUCT_NOT_FOUND',
      clientMessage: '존재하지 않는 회원권 상품입니다.',
      serverMessage: `존재하지 않는 회원권 상품입니다. id: ${id}`,
    });
  }
}

export class MembershipProductAlreadyStoppedException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MEMBERSHIP_PRODUCT_ALREADY_STOPPED',
      clientMessage: '이미 판매 중지된 상품입니다.',
      serverMessage: `이미 판매 중지된 상품입니다. id: ${id}`,
    });
  }
}

export class MembershipProductAlreadyOnSaleException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MEMBERSHIP_PRODUCT_ALREADY_ON_SALE',
      clientMessage: '이미 판매 중인 상품입니다.',
      serverMessage: `이미 판매 중인 상품입니다. id: ${id}`,
    });
  }
}

export class MembershipProductNotOnSaleException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'MEMBERSHIP_PRODUCT_NOT_ON_SALE',
      clientMessage: '판매 중지된 상품으로는 등록할 수 없습니다.',
      serverMessage: `판매 중지된 상품입니다. id: ${id}`,
    });
  }
}

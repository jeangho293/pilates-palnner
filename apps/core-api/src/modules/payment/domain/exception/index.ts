import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class PaymentNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'PAYMENT_NOT_FOUND',
      clientMessage: '존재하지 않는 결제입니다.',
      serverMessage: `존재하지 않는 결제입니다. id: ${id}`,
    });
  }
}

export class PaymentNotRefundableException extends DddException {
  constructor({ id, status }: { id: number; status: string }) {
    super({
      statusCode: HttpStatus.CONFLICT,
      errorCode: status === 'refunded' ? 'PAYMENT_ALREADY_REFUNDED' : 'PAYMENT_NOT_REFUNDABLE',
      clientMessage: status === 'refunded' ? '이미 환불한 결제입니다.' : '완료된 결제만 환불할 수 있습니다.',
      serverMessage: `환불 불가 결제. id: ${id}, status: ${status}`,
    });
  }
}

export class PaymentGatewayException extends DddException {
  constructor({ message }: { message: string }) {
    super({
      statusCode: HttpStatus.BAD_GATEWAY,
      errorCode: 'PAYMENT_GATEWAY_FAILED',
      clientMessage: '결제사 환불 요청이 실패했습니다. 잠시 후 다시 시도하세요.',
      serverMessage: `결제사 오류: ${message}`,
    });
  }
}

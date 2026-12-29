import { Injectable } from '@nestjs/common';

/**
 * 결제사(토스페이먼츠) 연동 지점. 테스트 키를 넣으면 실제 테스트 환불 API를 부르는 구현으로 바꾼다.
 */
export abstract class PaymentGateway {
  abstract cancel(args: { paymentKey: string; amount: number; reason: string }): Promise<void>;
}

/** 키가 없는 개발·테스트 환경용 — 항상 성공한 것으로 본다 */
@Injectable()
export class MockPaymentGateway extends PaymentGateway {
  async cancel(): Promise<void> {
    await Promise.resolve();
  }
}

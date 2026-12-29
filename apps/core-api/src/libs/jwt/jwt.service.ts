import { Injectable } from '@nestjs/common';
import { JwtService as NestJwtService } from '@nestjs/jwt';

/** 직원 access token 유효 기간: 1일 */
const ACCESS_TOKEN_EXPIRES_IN = '1d';
/** 고객 access token 유효 기간: 7일 (휴대폰에서 자주 다시 로그인하지 않게) */
const CUSTOMER_TOKEN_EXPIRES_IN = '7d';

export interface AccessTokenPayload {
  staffId: number;
}

export interface CustomerTokenPayload {
  customerId: number;
  /** 토큰 종류 — 직원 토큰과 섞이지 않게 고객 토큰에만 붙인다 */
  typ: 'customer';
}

@Injectable()
export class JwtService {
  constructor(private readonly nestJwtService: NestJwtService) {}

  signAccessToken(payload: AccessTokenPayload) {
    return this.nestJwtService.sign(payload, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
  }

  /** 직원 토큰 검증. 고객 토큰(staffId 없음)은 거부한다 */
  verifyAccessToken(token: string) {
    const payload = this.nestJwtService.verify<AccessTokenPayload & { typ?: string }>(token);

    if (payload.typ || typeof payload.staffId !== 'number') {
      throw new Error('직원 토큰이 아닙니다.');
    }

    return payload;
  }

  signCustomerToken({ customerId }: { customerId: number }) {
    const payload: CustomerTokenPayload = { customerId, typ: 'customer' };
    return this.nestJwtService.sign(payload, { expiresIn: CUSTOMER_TOKEN_EXPIRES_IN });
  }

  /** 고객 토큰 검증. 직원 토큰은 거부한다 */
  verifyCustomerToken(token: string) {
    const payload = this.nestJwtService.verify<CustomerTokenPayload>(token);

    if (payload.typ !== 'customer' || typeof payload.customerId !== 'number') {
      throw new Error('고객 토큰이 아닙니다.');
    }

    return payload;
  }
}

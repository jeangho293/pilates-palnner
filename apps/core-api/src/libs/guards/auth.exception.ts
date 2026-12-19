import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

/** 토큰이 없거나 잘못됐거나, 토큰의 직원을 더 이상 인정할 수 없을 때 (없음·퇴사) */
export class UnauthorizedException extends DddException {
  constructor({ serverMessage }: { serverMessage: string }) {
    super({
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'UNAUTHORIZED',
      clientMessage: '로그인이 필요합니다.',
      serverMessage,
    });
  }
}

/** 토큰 유효 기간(1일)이 지났을 때 */
export class SessionExpiredException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'SESSION_EXPIRED',
      clientMessage: '로그인이 만료되었습니다. 다시 로그인하세요.',
      serverMessage: 'access token이 만료되었습니다.',
    });
  }
}

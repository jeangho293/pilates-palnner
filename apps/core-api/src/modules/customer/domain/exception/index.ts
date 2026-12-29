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

export class KakaoLoginDisabledException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      errorCode: 'KAKAO_LOGIN_DISABLED',
      clientMessage: '카카오 로그인이 아직 설정되지 않았습니다.',
      serverMessage: 'KAKAO_REST_API_KEY가 없습니다.',
    });
  }
}

export class KakaoLoginFailedException extends DddException {
  constructor({ reason }: { reason: string }) {
    super({
      statusCode: HttpStatus.UNAUTHORIZED,
      errorCode: 'KAKAO_LOGIN_FAILED',
      clientMessage: '카카오 로그인에 실패했습니다. 다시 시도해 주세요.',
      serverMessage: `카카오 로그인 실패: ${reason}`,
    });
  }
}

export class DevLoginDisabledException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.FORBIDDEN,
      errorCode: 'DEV_LOGIN_DISABLED',
      clientMessage: '개발용 로그인은 사용할 수 없습니다.',
      serverMessage: '개발용 로그인이 꺼져 있습니다 (운영 또는 CUSTOMER_DEV_LOGIN=false).',
    });
  }
}

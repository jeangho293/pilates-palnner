import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { ConfigsService } from '@configs';
import { JwtService } from '@libs/jwt';
import { Customer } from '../domain/customer.entity';
import { DevLoginDisabledException } from '../domain/exception';
import { CustomerRepository } from '../infrastructure/customer.repository';
import { KakaoClient } from '../infrastructure/kakao.client';

/** 개발용 로그인 고객의 kakaoId 접두사 — 실제 카카오 ID(숫자)와 겹치지 않는다 */
export const DEV_KAKAO_PREFIX = 'dev-';

/**
 * 고객 로그인 — 카카오 로그인, 키가 없는 개발 환경에서는 개발용 로그인.
 * 처음 로그인하면 고객을 만들고, needsProfile로 정보 확인(휴대폰·개인정보 동의)이 필요한지 알려 준다.
 */
@Injectable()
export class CustomerAuthService extends DddService {
  constructor(
    private readonly customerRepository: CustomerRepository,
    private readonly kakaoClient: KakaoClient,
    private readonly jwtService: JwtService,
    private readonly configsService: ConfigsService
  ) {
    super();
  }

  /** 고객 웹이 어떤 로그인 버튼을 보여 줄지 */
  config() {
    return { kakao: this.kakaoClient.enabled, devLogin: this.configsService.kakao.devLogin };
  }

  kakaoAuthorizeUrl({ redirectUri, state }: { redirectUri: string; state?: string }) {
    return { url: this.kakaoClient.authorizeUrl({ redirectUri, state }) };
  }

  async loginWithKakao({ code, redirectUri }: { code: string; redirectUri: string }) {
    const user = await this.kakaoClient.getUser({ code, redirectUri });

    return this.login({ kakaoId: user.kakaoId, name: user.nickname ?? '고객' });
  }

  /** 개발용 로그인 — 카카오 없이 이름(또는 데모 키)으로 고객을 만들거나 찾는다 */
  async devLogin({ key, name }: { key: string; name?: string }) {
    if (!this.configsService.kakao.devLogin) {
      throw new DevLoginDisabledException();
    }

    return this.login({ kakaoId: `${DEV_KAKAO_PREFIX}${key.trim()}`, name: name?.trim() || key.trim() });
  }

  private async login({ kakaoId, name }: { kakaoId: string; name: string }) {
    let customer = await this.customerRepository.findByKakaoId(kakaoId);
    const isNew = !customer;

    if (!customer) {
      customer = Customer.ofKakao({ kakaoId, name });
      await this.customerRepository.save([customer]);
    }

    return {
      accessToken: this.jwtService.signCustomerToken({ customerId: customer.id }),
      isNew,
      needsProfile: customer.needsProfile,
    };
  }
}

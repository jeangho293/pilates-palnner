import { Injectable } from '@nestjs/common';
import { ConfigsService } from '@configs';
import { KakaoLoginDisabledException, KakaoLoginFailedException } from '../domain/exception';

const AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';
const TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const ME_URL = 'https://kapi.kakao.com/v2/user/me';

export interface KakaoUser {
  kakaoId: string;
  nickname: string | null;
}

/**
 * 카카오 로그인 (REST API, 인가 코드 방식).
 * 고객 웹이 authorizeUrl로 보냄 → 카카오가 redirectUri로 code를 돌려줌 → 서버가 code로 사용자 조회.
 */
@Injectable()
export class KakaoClient {
  constructor(private readonly configsService: ConfigsService) {}

  get enabled() {
    return !!this.configsService.kakao.restApiKey;
  }

  authorizeUrl({ redirectUri, state }: { redirectUri: string; state?: string }) {
    const params = new URLSearchParams({
      client_id: this.restApiKey,
      redirect_uri: redirectUri,
      response_type: 'code',
    });
    if (state) params.set('state', state);
    return `${AUTHORIZE_URL}?${params.toString()}`;
  }

  async getUser({ code, redirectUri }: { code: string; redirectUri: string }): Promise<KakaoUser> {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: this.restApiKey,
      redirect_uri: redirectUri,
      code,
    });
    const secret = this.configsService.kakao.clientSecret;
    if (secret) body.set('client_secret', secret);

    const tokenRes = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body,
    });
    if (!tokenRes.ok) {
      throw new KakaoLoginFailedException({ reason: `token ${tokenRes.status} ${await tokenRes.text()}` });
    }
    const { access_token: accessToken } = (await tokenRes.json()) as { access_token: string };

    const meRes = await fetch(ME_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!meRes.ok) {
      throw new KakaoLoginFailedException({ reason: `me ${meRes.status}` });
    }
    const me = (await meRes.json()) as {
      id: number;
      kakao_account?: { profile?: { nickname?: string } };
      properties?: { nickname?: string };
    };

    return { kakaoId: String(me.id), nickname: me.kakao_account?.profile?.nickname ?? me.properties?.nickname ?? null };
  }

  private get restApiKey() {
    const key = this.configsService.kakao.restApiKey;
    if (!key) throw new KakaoLoginDisabledException();
    return key;
  }
}

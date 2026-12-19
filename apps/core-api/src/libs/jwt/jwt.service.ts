import { Injectable } from '@nestjs/common';
import { JwtService as NestJwtService } from '@nestjs/jwt';

/** access token 유효 기간: 1일 */
const ACCESS_TOKEN_EXPIRES_IN = '1d';

export interface AccessTokenPayload {
  staffId: number;
}

@Injectable()
export class JwtService {
  constructor(private readonly nestJwtService: NestJwtService) {}

  signAccessToken(payload: AccessTokenPayload) {
    return this.nestJwtService.sign(payload, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
  }

  verifyAccessToken(token: string) {
    return this.nestJwtService.verify<AccessTokenPayload>(token);
  }
}

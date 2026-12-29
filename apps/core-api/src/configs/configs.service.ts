import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { DataSourceOptions } from 'typeorm';
import type { KakaoConfig } from './configuration';

@Injectable()
export class ConfigsService {
  constructor(private readonly configService: ConfigService) {}

  isLocal() {
    return process.env.NODE_ENV === 'local';
  }

  isProduction() {
    return process.env.NODE_ENV === 'production';
  }

  get mysql() {
    return this.configService.getOrThrow<DataSourceOptions>('mysql');
  }

  get jwt() {
    return this.configService.getOrThrow<{ secret: string }>('jwt');
  }

  get kakao() {
    return this.configService.getOrThrow<KakaoConfig>('kakao');
  }
}

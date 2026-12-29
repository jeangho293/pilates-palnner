import type { DataSourceOptions } from 'typeorm';

interface AppConfig {
  mysql: DataSourceOptions;
  jwt: {
    secret: string;
  };
  kakao: KakaoConfig;
}

export interface KakaoConfig {
  /** 카카오 개발자 앱 REST API 키. 없으면 카카오 로그인을 끄고 개발용 로그인만 쓴다 */
  restApiKey: string | null;
  /** 보안 설정에서 Client Secret을 켰을 때만 */
  clientSecret: string | null;
  /** 개발용 로그인(카카오 없이 데모 고객으로 로그인) 허용 여부. 운영에서는 항상 꺼진다 */
  devLogin: boolean;
}

export default (env: Record<string, any> = process.env): AppConfig => ({
  mysql: {
    type: 'mysql',
    host: env.MYSQL_HOST,
    username: env.MYSQL_USERNAME,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
    port: 3306,
  },
  jwt: {
    secret: env.JWT_SECRET,
  },
  kakao: {
    // NOTE: 설정 검증이 undefined를 누락으로 보므로 선택 값은 null로 둔다
    restApiKey: env.KAKAO_REST_API_KEY || null,
    clientSecret: env.KAKAO_CLIENT_SECRET || null,
    devLogin: env.NODE_ENV !== 'production' && env.CUSTOMER_DEV_LOGIN !== 'false',
  },
});

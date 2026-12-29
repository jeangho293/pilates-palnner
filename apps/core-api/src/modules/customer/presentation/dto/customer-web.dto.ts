import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUrl, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class KakaoAuthorizeQueryDto {
  @IsUrl({ require_tld: false })
  redirectUri: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  state?: string;
}

export class KakaoLoginDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @IsUrl({ require_tld: false })
  redirectUri: string;
}

export class DevLoginDto {
  /** 같은 key면 같은 고객으로 로그인한다 (예: demo-applied) */
  @IsString()
  @IsNotEmpty({ message: '로그인할 이름을 입력하세요.' })
  @MaxLength(40)
  @Transform(trim)
  key: string;

  @IsString()
  @IsOptional()
  @MaxLength(30)
  @Transform(trim)
  name?: string;
}

export class CustomerMeUpdateDto {
  @IsString()
  @IsNotEmpty({ message: '이름을 입력하세요.' })
  @MaxLength(30)
  @Transform(trim)
  name: string;

  @Matches(/^01\d-?\d{3,4}-?\d{4}$/, { message: '휴대폰 번호 형식이 올바르지 않습니다.' })
  phoneNumber: string;

  /** 개인정보 수집·이용 동의 (처음 한 번) */
  @IsBoolean()
  @IsOptional()
  agreePrivacy?: boolean;
}

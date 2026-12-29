import { PaginationDto } from '@libs/utils';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { MembershipStatus } from '../../domain/membership.entity';

const MEMBER_SORT_FIELDS = ['name', 'registeredOn', 'remainingCount', 'expiredOn'] as const;

export class MemberQueryDto extends PaginationDto {
  @IsIn(MEMBER_SORT_FIELDS)
  @IsOptional()
  declare sort?: (typeof MEMBER_SORT_FIELDS)[number];

  /** 이름 일부 또는 휴대폰 번호 뒷자리 */
  @IsString()
  @IsOptional()
  keyword?: string;

  /** 현재 회원권 상태 (오늘 기준) */
  @IsEnum(MembershipStatus)
  @IsOptional()
  status?: MembershipStatus;
}

export class MemberMemoDto {
  @IsString()
  @IsOptional()
  @MaxLength(2000)
  memo?: string | null;
}

export class MembershipAdjustDto {
  /** 증감 (0이 아닌 정수, 예: +1, -2) */
  @IsInt()
  delta: number;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: '조정 사유를 입력하세요.' })
  @MaxLength(200)
  reason: string;
}

export class MembershipHoldDto {
  /** 홀딩 시작일 (YYYY-MM-DD, 오늘 이후) */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '시작일은 YYYY-MM-DD 형식이어야 합니다.' })
  startedOn: string;

  /** 홀딩 일수 (1~30) */
  @IsInt()
  @Min(1)
  @Max(30, { message: '홀딩은 한 번에 30일까지 할 수 있습니다.' })
  days: number;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  reason?: string;
}

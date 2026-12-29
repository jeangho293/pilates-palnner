import { ClassType } from '@libs/enums';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export class ClassSessionRepeatDto {
  /** 반복 요일 (ISO: 1=월 … 7=일) */
  @IsArray()
  @ArrayMinSize(1, { message: '반복 요일을 하나 이상 고르세요.' })
  @ArrayMaxSize(7)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  weekdays: number[];

  /** 반복 주 수 (1~12) */
  @IsInt()
  @Min(1)
  @Max(12, { message: '반복은 최대 12주까지 만들 수 있습니다.' })
  weeks: number;
}

export class ClassSessionCreateDto {
  @IsEnum(ClassType)
  classType: ClassType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  title: string;

  @IsInt()
  instructorId: number;

  /** 시작 날짜 (반복이면 첫 주의 기준 날짜) */
  @Matches(DATE, { message: '날짜는 YYYY-MM-DD 형식이어야 합니다.' })
  date: string;

  @Matches(TIME, { message: '시작 시각은 HH:mm 형식이어야 합니다.' })
  startTime: string;

  @Matches(TIME, { message: '종료 시각은 HH:mm 형식이어야 합니다.' })
  endTime: string;

  /** 정원 (개인 수업은 무시하고 1) */
  @IsInt()
  @Min(1)
  @Max(100)
  capacity: number;

  @ValidateNested()
  @Type(() => ClassSessionRepeatDto)
  @IsOptional()
  repeat?: ClassSessionRepeatDto;
}

export class ClassSessionQueryDto {
  /** 조회 시작 날짜 (포함) */
  @Matches(DATE, { message: 'from은 YYYY-MM-DD 형식이어야 합니다.' })
  from: string;

  /** 조회 끝 날짜 (포함) — 최대 62일 */
  @Matches(DATE, { message: 'to는 YYYY-MM-DD 형식이어야 합니다.' })
  to: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  instructorId?: number;

  @IsEnum(ClassType)
  @IsOptional()
  classType?: ClassType;
}

export class ClassSessionChangeInstructorDto {
  @IsInt()
  instructorId: number;
}

export class ClassSessionCancelDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: '취소 사유를 입력하세요.' })
  @MaxLength(200)
  reason: string;
}

/** 수업 일정 응답 */
export interface ClassSessionResponse {
  id: number;
  classType: ClassType;
  title: string;
  startedOn: string;
  endedOn: string;
  capacity: number;
  /** 예약·체험 배정 인원 (MVP2는 체험 배정 수) */
  bookedCount: number;
  /** 화면용 상태 — 종료 시각이 지나면 finished */
  status: string;
  canceledReason: string | null;
  recurrenceGroupId: string | null;
  instructor: { id: number; name: string };
}

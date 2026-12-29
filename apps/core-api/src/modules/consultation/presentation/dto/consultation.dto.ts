import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ConsultationChannel, ConsultationStage, DesiredClassType, LeadSource } from '../../domain/consultation.entity';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** 전화 상담 직접 등록 */
export class ConsultationCreateDto {
  @IsString()
  @IsNotEmpty({ message: '이름을 입력하세요.' })
  @MaxLength(30)
  @Transform(trim)
  name: string;

  @Matches(/^01\d-?\d{3,4}-?\d{4}$/, { message: '휴대폰 번호 형식이 올바르지 않습니다.' })
  phoneNumber: string;

  @IsEnum(DesiredClassType)
  desiredClassType: DesiredClassType;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  desiredTimeSlot?: string;

  @IsEnum(LeadSource)
  leadSource: LeadSource;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  inquiry?: string;

  @IsInt()
  @IsOptional()
  assigneeId?: number;
}

export class ConsultationBoardQueryDto {
  @IsString()
  @IsOptional()
  keyword?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  assigneeId?: number;

  @IsEnum(ConsultationChannel)
  @IsOptional()
  channel?: ConsultationChannel;
}

export class ConsultationEnrollmentDto {
  @IsInt()
  productId: number;

  /** 회원권 시작일 (YYYY-MM-DD) */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '시작일은 YYYY-MM-DD 형식이어야 합니다.' })
  startedOn: string;

  /** 현장 결제 금액(원) */
  @IsInt()
  @Min(0)
  paidAmount: number;
}

export class ConsultationStageDto {
  @IsEnum(ConsultationStage)
  stage: ConsultationStage;

  /** 체험 예약으로 옮길 때 */
  @ValidateIf((o: ConsultationStageDto) => o.stage === ConsultationStage.TRIAL_SCHEDULED)
  @IsInt()
  trialSessionId?: number;

  /** 이탈로 옮길 때 */
  @ValidateIf((o: ConsultationStageDto) => o.stage === ConsultationStage.DROPPED)
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: '이탈 사유를 입력하세요.' })
  @MaxLength(200)
  dropReason?: string;

  /** 등록 완료로 옮길 때 */
  @ValidateIf((o: ConsultationStageDto) => o.stage === ConsultationStage.ENROLLED)
  @ValidateNested()
  @Type(() => ConsultationEnrollmentDto)
  enrollment?: ConsultationEnrollmentDto;
}

export class ConsultationAssigneeDto {
  /** null이면 미배정 */
  @IsInt()
  @IsOptional()
  assigneeId?: number | null;
}

export class ConsultationNoteDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: '메모 내용을 입력하세요.' })
  @MaxLength(2000)
  content: string;
}

export class ConsultationTrialSessionDto {
  @IsInt()
  trialSessionId: number;
}

/** 고객 웹 상담 신청 — 이름·휴대폰은 고객 정보에서 가져온다 */
export class CustomerConsultationCreateDto {
  @IsEnum(DesiredClassType, { message: '희망 수업 종류를 골라 주세요.' })
  desiredClassType: DesiredClassType;

  @IsString()
  @IsNotEmpty({ message: '희망 시간대를 알려 주세요.' })
  @MaxLength(100)
  @Transform(trim)
  desiredTimeSlot: string;

  @IsEnum(LeadSource, { message: '센터를 알게 된 경로를 골라 주세요.' })
  leadSource: LeadSource;

  @IsString()
  @IsOptional()
  @MaxLength(2000)
  inquiry?: string;
}

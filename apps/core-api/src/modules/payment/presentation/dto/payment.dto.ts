import { PaginationDto } from '@libs/utils';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaymentMethod, PaymentStatus } from '../../domain/payment.entity';

const PAYMENT_SORT_FIELDS = ['paidOn', 'amount', 'createdAt'] as const;

export class PaymentQueryDto extends PaginationDto {
  @IsIn(PAYMENT_SORT_FIELDS)
  @IsOptional()
  declare sort?: (typeof PAYMENT_SORT_FIELDS)[number];

  /** 회원 이름 또는 주문 번호 */
  @IsString()
  @IsOptional()
  keyword?: string;

  @IsEnum(PaymentStatus)
  @IsOptional()
  status?: PaymentStatus;

  @IsEnum(PaymentMethod)
  @IsOptional()
  method?: PaymentMethod;
}

export class PaymentRefundDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: '환불 사유를 입력하세요.' })
  @MaxLength(200)
  reason: string;
}

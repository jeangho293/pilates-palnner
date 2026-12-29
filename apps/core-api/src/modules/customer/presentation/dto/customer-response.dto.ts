import type { CalendarDate } from '@libs/types';
import { ResponseDto } from '@libs/utils';
import { Exclude, Expose } from 'class-transformer';

/**
 * 목록·상세 공통. 휴대폰 번호는 가린 값만 준다 (전체 번호는 /:id/phone).
 */
@Exclude()
export class AdminCustomerResponseDto extends ResponseDto {
  @Expose()
  id: number;

  @Expose()
  name: string;

  @Expose()
  phoneNumberMasked: string | null;

  @Expose()
  privacyAgreedOn: CalendarDate | null;
}

@Exclude()
export class AdminCustomerDetailResponseDto extends AdminCustomerResponseDto {
  @Expose()
  kakaoLinked: boolean;
}

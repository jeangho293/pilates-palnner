import { PaginationDto } from '@libs/utils';
import { IsIn, IsOptional, IsString } from 'class-validator';

const CUSTOMER_SORT_FIELDS = ['name', 'createdAt', 'privacyAgreedOn'] as const;
type CustomerSortField = (typeof CUSTOMER_SORT_FIELDS)[number];

export const CUSTOMER_JOINED_FILTERS = ['thisWeek'] as const;
export type CustomerJoinedFilter = (typeof CUSTOMER_JOINED_FILTERS)[number];

export class AdminCustomerQueryDto extends PaginationDto {
  @IsIn(CUSTOMER_SORT_FIELDS)
  @IsOptional()
  declare sort?: CustomerSortField;

  /** 이름 일부 또는 휴대폰 번호 뒷자리 */
  @IsString()
  @IsOptional()
  keyword?: string;

  /** thisWeek: 이번 주(월요일 0시, KST) 이후 가입 */
  @IsIn(CUSTOMER_JOINED_FILTERS)
  @IsOptional()
  joined?: CustomerJoinedFilter;
}

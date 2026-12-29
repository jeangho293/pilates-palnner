import { ClassType } from '@libs/enums';
import { PaginationDto, ResponseDto } from '@libs/utils';
import { Exclude, Expose, Transform } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { MembershipProductStatus } from '../../domain/membership-product.entity';

const PRODUCT_SORT_FIELDS = ['name', 'classType', 'totalCount', 'validDays', 'price', 'createdAt'] as const;

export class MembershipProductQueryDto extends PaginationDto {
  @IsIn(PRODUCT_SORT_FIELDS)
  @IsOptional()
  declare sort?: (typeof PRODUCT_SORT_FIELDS)[number];

  @IsEnum(MembershipProductStatus)
  @IsOptional()
  status?: MembershipProductStatus;
}

export class MembershipProductCreateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  name: string;

  @IsEnum(ClassType)
  classType: ClassType;

  @IsInt()
  @Min(1, { message: '횟수는 1회 이상이어야 합니다.' })
  totalCount: number;

  @IsInt()
  @Min(1, { message: '유효기간은 1일 이상이어야 합니다.' })
  validDays: number;

  @IsInt()
  @Min(0, { message: '가격은 0원 이상이어야 합니다.' })
  price: number;
}

@Exclude()
export class MembershipProductResponseDto extends ResponseDto {
  @Expose()
  id: number;

  @Expose()
  name: string;

  @Expose()
  classType: ClassType;

  @Expose()
  totalCount: number;

  @Expose()
  validDays: number;

  @Expose()
  price: number;

  @Expose()
  status: MembershipProductStatus;
}

import type { CalendarDate } from '@libs/types';
import { ResponseDto } from '@libs/utils';
import { StaffRole, StaffStatus } from '@modules/staff/domain/staff.entity';
import { Exclude, Expose, Type } from 'class-transformer';

@Exclude()
class StaffResponseDto extends ResponseDto {
  @Expose()
  id: string;

  @Expose()
  email: string;

  @Expose()
  name: string;

  @Expose()
  role: StaffRole;

  @Expose()
  status: StaffStatus;

  @Expose()
  lastLoginOn: CalendarDate | null;

  @Expose()
  exitedOn: CalendarDate | null;
}

@Exclude()
export class AdminStaffResponseDto extends StaffResponseDto {}

@Exclude()
class StaffInstructorSummaryDto {
  @Expose()
  id: number;

  @Expose()
  name: string;

  @Expose()
  profileImageUrl: string | null;

  @Expose()
  isPublic: boolean;
}

/**
 * 직원 상세. 강사 역할이면 연결된 강사 프로필 요약을 함께 준다 (없으면 null).
 */
@Exclude()
export class AdminStaffDetailResponseDto extends StaffResponseDto {
  @Expose()
  @Type(() => StaffInstructorSummaryDto)
  instructor: StaffInstructorSummaryDto | null;
}

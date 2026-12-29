import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { ReservationStatus } from '../../domain/reservation.entity';

export class ReservationCreateDto {
  @IsInt()
  memberId: number;

  /** 생략하면 쓸 수 있는 회원권 중 만료일이 가까운 것부터 */
  @IsInt()
  @IsOptional()
  membershipId?: number;
}

export class ReservationCancelDto {
  /** 취소 마감 이후일 때만 쓴다 — 횟수를 돌려줄지 직원이 고른다 (마감 전이면 항상 돌려준다) */
  @IsBoolean()
  @IsOptional()
  restoreCount?: boolean;
}

export class AttendanceCorrectDto {
  @IsIn([ReservationStatus.ATTENDED, ReservationStatus.ABSENT])
  status: ReservationStatus.ATTENDED | ReservationStatus.ABSENT;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsOptional()
  @MaxLength(200)
  reason?: string;
}

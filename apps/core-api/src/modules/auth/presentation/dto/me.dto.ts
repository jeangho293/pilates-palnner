import { StaffRole, StaffStatus } from '@modules/staff/domain/staff.entity';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class MeDto {
  @Expose()
  id: number;

  @Expose()
  name: string;

  @Expose()
  email: string;

  @Expose()
  role: StaffRole;

  @Expose()
  status: StaffStatus;
}

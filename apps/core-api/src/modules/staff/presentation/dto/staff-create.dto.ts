import { StaffRole } from '@modules/staff/domain/staff.entity';
import { IsEmail, IsEnum, IsNotEmpty, IsString } from 'class-validator';

export class StaffCreateDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsEnum(StaffRole)
  role: StaffRole;
}

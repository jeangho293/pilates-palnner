import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class StaffChangePasswordDto {
  // NOTE: 8자 규칙 이전에 만든 비밀번호도 바꿀 수 있도록 길이는 검사하지 않는다.
  @IsString()
  @IsNotEmpty({ message: '현재 비밀번호를 입력해주세요.' })
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: '비밀번호는 8자 이상이어야 합니다.' })
  newPassword: string;

  @IsString()
  @MinLength(8, { message: '비밀번호는 8자 이상이어야 합니다.' })
  confirmNewPassword: string;
}

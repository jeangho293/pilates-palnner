import { ToBoolean } from '@libs/decorators';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * 강사 본인이 바꿀 수 있는 소개 내용. 사진은 사진 업로드 API로 바꾼다.
 */
export class InstructorProfileUpdateDto {
  @IsString()
  @IsNotEmpty({ message: '표시 이름을 입력하세요.' })
  @MaxLength(30, { message: '표시 이름은 30자 이하로 입력하세요.' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  name: string;

  @IsString()
  @MaxLength(1000, { message: '경력은 1000자 이하로 입력하세요.' })
  career: string;

  @IsArray()
  @ArrayMaxSize(10, { message: '전문 분야는 10개까지 입력할 수 있습니다.' })
  @IsString({ each: true })
  @MaxLength(20, { each: true, message: '전문 분야는 하나에 20자 이하로 입력하세요.' })
  specialties: string[];

  @IsString()
  @MaxLength(1000, { message: '소개글은 1000자 이하로 입력하세요.' })
  introduction: string;
}

/**
 * 관리자 수정. 공개 여부도 함께 바꿀 수 있다 (생략하면 그대로).
 */
export class AdminInstructorUpdateDto extends InstructorProfileUpdateDto {
  @ToBoolean()
  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;
}

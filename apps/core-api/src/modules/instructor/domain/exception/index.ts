import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class InstructorNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'INSTRUCTOR_NOT_FOUND',
      clientMessage: '존재하지 않는 강사입니다.',
      serverMessage: `존재하지 않는 강사입니다. id: ${id}`,
    });
  }
}

export class InstructorStaffExitedException extends DddException {
  constructor({ staffId }: { staffId: number }) {
    super({
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'INSTRUCTOR_STAFF_EXITED',
      clientMessage: '퇴사한 직원의 프로필은 공개할 수 없습니다. 직원을 먼저 복귀 처리하세요.',
      serverMessage: `퇴사한 직원의 프로필은 공개할 수 없습니다. staffId: ${staffId}`,
    });
  }
}

export class MyInstructorProfileNotFoundException extends DddException {
  constructor({ staffId }: { staffId: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'INSTRUCTOR_NOT_FOUND',
      clientMessage: '연결된 강사 프로필이 없습니다. 관리자에게 문의하세요.',
      serverMessage: `연결된 강사 프로필이 없습니다. staffId: ${staffId}`,
    });
  }
}

export class InstructorPhotoRequiredException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PHOTO_REQUIRED',
      clientMessage: '올릴 사진을 선택하세요.',
      serverMessage: '업로드 파일(file)이 없습니다.',
    });
  }
}

export class InstructorPhotoInvalidTypeException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PHOTO_INVALID_TYPE',
      clientMessage: '이미지 파일(JPG·PNG·WEBP)만 올릴 수 있습니다.',
      serverMessage: 'jpg·png·webp가 아닌 파일입니다.',
    });
  }
}

export class InstructorPhotoTooLargeException extends DddException {
  constructor({ size }: { size?: number } = {}) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PHOTO_TOO_LARGE',
      clientMessage: '5MB 이하의 사진을 올려 주세요.',
      serverMessage: `사진 용량이 5MB를 넘습니다. size: ${size ?? 'unknown'}`,
    });
  }
}

import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class ClassSessionNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CLASS_SESSION_NOT_FOUND',
      clientMessage: '존재하지 않는 수업 일정입니다.',
      serverMessage: `존재하지 않는 수업 일정입니다. id: ${id}`,
    });
  }
}

/**
 * 같은 강사가 같은 시간에 이미 수업이 있다. 화면이 그대로 보여 줄 수 있게 겹친 수업을 문구에 담는다.
 */
export class ClassSessionOverlapException extends DddException {
  constructor({ instructorName, when, title }: { instructorName: string; when: string; title: string }) {
    super({
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CLASS_SESSION_OVERLAP',
      clientMessage: `${instructorName} 강사는 ${when}에 이미 '${title}' 수업이 있습니다. 시간을 바꾸거나 다른 강사를 고르세요.`,
      serverMessage: `강사 시간 겹침. instructor: ${instructorName}, when: ${when}, title: ${title}`,
    });
  }
}

export class ClassSessionInvalidTimeException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CLASS_SESSION_INVALID_TIME',
      clientMessage: '종료 시각은 시작 시각보다 뒤여야 합니다.',
      serverMessage: '종료 시각이 시작 시각보다 앞서거나 같습니다.',
    });
  }
}

export class ClassSessionNoDatesException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CLASS_SESSION_NO_DATES',
      clientMessage: '만들 수업 일정이 없습니다. 반복 요일과 시작 날짜를 확인하세요.',
      serverMessage: '반복 조건으로 만들어지는 날짜가 없습니다.',
    });
  }
}

export class ClassSessionNotCancelableException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CLASS_SESSION_NOT_CANCELABLE',
      clientMessage: '예정된 수업만 취소할 수 있습니다.',
      serverMessage: `예정 상태가 아닌 수업은 취소할 수 없습니다. id: ${id}`,
    });
  }
}

export class InstructorNotAssignableException extends DddException {
  constructor({ instructorId }: { instructorId: number }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'INSTRUCTOR_NOT_ASSIGNABLE',
      clientMessage: '퇴사한 강사에게는 수업을 배정할 수 없습니다.',
      serverMessage: `배정할 수 없는 강사입니다. instructorId: ${instructorId}`,
    });
  }
}

export class ClassSessionInvalidRangeException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CLASS_SESSION_INVALID_RANGE',
      clientMessage: '조회 기간이 올바르지 않습니다. (최대 62일)',
      serverMessage: '조회 기간이 올바르지 않거나 62일을 넘습니다.',
    });
  }
}

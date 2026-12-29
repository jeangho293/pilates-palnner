import { DddException } from '@libs/ddd';
import { HttpStatus } from '@nestjs/common';

export class ConsultationNotFoundException extends DddException {
  constructor({ id }: { id: number }) {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      errorCode: 'CONSULTATION_NOT_FOUND',
      clientMessage: '존재하지 않는 상담 신청입니다.',
      serverMessage: `존재하지 않는 상담 신청입니다. id: ${id}`,
    });
  }
}

export class ConsultationInvalidStageException extends DddException {
  constructor({ from, to }: { from: string; to: string }) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CONSULTATION_INVALID_STAGE',
      clientMessage: '이 단계로는 옮길 수 없습니다.',
      serverMessage: `허용되지 않은 상담 단계 전이. ${from} → ${to}`,
    });
  }
}

export class ConsultationDropReasonRequiredException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CONSULTATION_DROP_REASON_REQUIRED',
      clientMessage: '이탈 사유를 입력하세요.',
      serverMessage: '이탈 사유가 없습니다.',
    });
  }
}

export class ConsultationTrialSessionRequiredException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CONSULTATION_TRIAL_SESSION_REQUIRED',
      clientMessage: '체험 수업 일정을 고르세요.',
      serverMessage: '체험 예약에는 trialSessionId가 필요합니다.',
    });
  }
}

export class ConsultationEnrollmentRequiredException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CONSULTATION_ENROLLMENT_REQUIRED',
      clientMessage: '등록할 회원권 상품과 결제 금액을 입력하세요.',
      serverMessage: '등록 완료에는 enrollment가 필요합니다.',
    });
  }
}

export class TrialSessionUnavailableException extends DddException {
  constructor({ reason }: { reason: 'not_scheduled' | 'full' }) {
    super({
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'TRIAL_SESSION_UNAVAILABLE',
      clientMessage:
        reason === 'full'
          ? '정원이 찬 수업입니다. 다른 수업을 고르세요.'
          : '예정된 수업에만 체험을 배정할 수 있습니다.',
      serverMessage: `체험 배정 불가: ${reason}`,
    });
  }
}

export class ConsultationNotTrialScheduledException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CONSULTATION_NOT_TRIAL_SCHEDULED',
      clientMessage: '체험 예약 단계에서만 체험 수업을 바꿀 수 있습니다.',
      serverMessage: '체험 예약 단계가 아닙니다.',
    });
  }
}

export class ConsultationInProgressException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.CONFLICT,
      errorCode: 'CONSULTATION_IN_PROGRESS',
      clientMessage: '진행 중인 상담 신청이 있어요. 센터가 곧 연락드릴게요.',
      serverMessage: '고객에게 진행 중(등록 완료·이탈 아님)인 상담 신청이 이미 있습니다.',
    });
  }
}

export class CustomerProfileRequiredException extends DddException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'CUSTOMER_PROFILE_REQUIRED',
      clientMessage: '휴대폰 번호와 개인정보 수집 동의를 먼저 확인해 주세요.',
      serverMessage: '고객의 휴대폰 번호 또는 개인정보 동의가 없습니다.',
    });
  }
}

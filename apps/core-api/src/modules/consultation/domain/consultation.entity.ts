import { DddBaseAggregate } from '@libs/ddd';
import type { CalendarDate } from '@libs/types';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Customer } from '@modules/customer/domain/customer.entity';
import { Staff } from '@modules/staff/domain/staff.entity';
import { ClassSession } from '@modules/class-session/domain/class-session.entity';
import { Member } from '@modules/member/domain/member.entity';
import { ConsultationDropReasonRequiredException, ConsultationInvalidStageException } from './exception';

export enum ConsultationChannel {
  WEB = 'web',
  PHONE = 'phone',
}

export enum DesiredClassType {
  GROUP = 'group',
  PRIVATE = 'private',
  UNDECIDED = 'undecided',
}

export enum LeadSource {
  SEARCH = 'search',
  INSTAGRAM = 'instagram',
  BLOG = 'blog',
  REFERRAL = 'referral',
  WALK_IN = 'walk_in',
  OTHER = 'other',
}

export enum ConsultationStage {
  APPLIED = 'applied',
  CONTACTED = 'contacted',
  TRIAL_SCHEDULED = 'trial_scheduled',
  TRIAL_DONE = 'trial_done',
  ENROLLED = 'enrolled',
  DROPPED = 'dropped',
}

/** 허용 단계 전이 — 체험 없이 연락 완료 → 등록 완료도 된다 (기획 확정) */
export const STAGE_TRANSITIONS: Record<ConsultationStage, ConsultationStage[]> = {
  [ConsultationStage.APPLIED]: [ConsultationStage.CONTACTED, ConsultationStage.DROPPED],
  [ConsultationStage.CONTACTED]: [
    ConsultationStage.TRIAL_SCHEDULED,
    ConsultationStage.ENROLLED,
    ConsultationStage.DROPPED,
  ],
  [ConsultationStage.TRIAL_SCHEDULED]: [ConsultationStage.TRIAL_DONE, ConsultationStage.DROPPED],
  [ConsultationStage.TRIAL_DONE]: [ConsultationStage.ENROLLED, ConsultationStage.DROPPED],
  [ConsultationStage.ENROLLED]: [],
  [ConsultationStage.DROPPED]: [],
};

/**
 * 체험 수업 자리를 차지하는 단계 — 체험 수업이 배정된 상담 중 이탈만 자리를 비운다
 * (체험 후 등록한 고객도 그 수업에 참석한 인원이다).
 */
export const TRIAL_BOOKED_STAGES = [
  ConsultationStage.TRIAL_SCHEDULED,
  ConsultationStage.TRIAL_DONE,
  ConsultationStage.ENROLLED,
];

type Ctor = {
  channel: ConsultationChannel;
  customerId?: number | null;
  name: string;
  phoneNumber: string;
  desiredClassType: DesiredClassType;
  desiredTimeSlot?: string | null;
  leadSource: LeadSource;
  inquiry?: string | null;
  assigneeId?: number | null;
  now: CalendarDate;
};

/**
 * 상담 신청 — CRM 카드. 단계는 신청 → 연락 완료 → 체험 예약 → 체험 완료 → 등록 완료, 또는 이탈.
 */
@Entity()
@Index(['stage'])
export class Consultation extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: true, comment: '고객 웹 신청이면 고객 ID' })
  customerId?: number | null;

  @ManyToOne(() => Customer, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'customerId' })
  customer?: Customer;

  @Column({ type: 'enum', enum: ConsultationChannel, comment: '접수 경로' })
  channel: ConsultationChannel;

  @Column()
  name: string;

  @Column({ type: 'varchar', length: 20 })
  phoneNumber: string;

  @Column({ type: 'enum', enum: DesiredClassType, comment: '희망 수업 종류' })
  desiredClassType: DesiredClassType;

  @Column({ type: 'varchar', length: 100, nullable: true, comment: '희망 시간대' })
  desiredTimeSlot?: string | null;

  @Column({ type: 'enum', enum: LeadSource, comment: '유입경로' })
  leadSource: LeadSource;

  @Column({ type: 'text', nullable: true, comment: '문의 내용' })
  inquiry?: string | null;

  @Column({ type: 'enum', enum: ConsultationStage, default: ConsultationStage.APPLIED })
  stage: ConsultationStage;

  @Column({ type: 'varchar', length: 30, comment: '현재 단계로 바뀐 시각 (체류 시간 계산용)' })
  stageChangedOn: CalendarDate;

  @Column({ type: 'int', nullable: true, comment: '담당 직원' })
  assigneeId?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'assigneeId' })
  assignee?: Staff;

  @Column({ type: 'int', nullable: true, comment: '배정된 체험 수업 일정' })
  trialSessionId?: number | null;

  @ManyToOne(() => ClassSession, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'trialSessionId' })
  trialSession?: ClassSession;

  @Column({ type: 'varchar', length: 200, nullable: true, comment: '이탈 사유' })
  dropReason?: string | null;

  @Column({ type: 'int', nullable: true, comment: '등록 완료 시 만든 회원' })
  memberId?: number | null;

  @ManyToOne(() => Member, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'memberId' })
  member?: Member;

  private constructor(args: Ctor) {
    super();

    if (args) {
      const { now, ...rest } = args;
      Object.assign(this, rest);
      this.stage = ConsultationStage.APPLIED;
      this.stageChangedOn = now;
    }
  }

  static of(args: Ctor) {
    return new Consultation(args);
  }

  canMoveTo(stage: ConsultationStage) {
    return STAGE_TRANSITIONS[this.stage].includes(stage);
  }

  /**
   * 단계를 옮긴다. 체험 수업·회원 연결 같은 단계별 준비는 서비스가 먼저 끝낸다.
   */
  moveTo({ stage, now, dropReason }: { stage: ConsultationStage; now: CalendarDate; dropReason?: string }) {
    if (!this.canMoveTo(stage)) {
      throw new ConsultationInvalidStageException({ from: this.stage, to: stage });
    }

    if (stage === ConsultationStage.DROPPED) {
      if (!dropReason?.trim()) {
        throw new ConsultationDropReasonRequiredException();
      }

      this.dropReason = dropReason.trim();
    }

    const from = this.stage;
    this.stage = stage;
    this.stageChangedOn = now;

    return from;
  }

  assignTrial(sessionId: number) {
    this.trialSessionId = sessionId;
  }

  linkMember(memberId: number) {
    this.memberId = memberId;
  }

  changeAssignee(assigneeId: number | null) {
    this.assigneeId = assigneeId;
  }
}

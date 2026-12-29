import { DddBaseAggregate } from '@libs/ddd';
import { ClassType } from '@libs/enums';
import type { CalendarDate } from '@libs/types';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Instructor } from '@modules/instructor/domain/instructor.entity';
import { Staff } from '@modules/staff/domain/staff.entity';
import { ClassSessionNotCancelableException } from './exception';

export enum ClassSessionStatus {
  SCHEDULED = 'scheduled',
  CANCELED = 'canceled',
  FINISHED = 'finished',
}

type Ctor = {
  classType: ClassType;
  title: string;
  instructorId: number;
  startedOn: CalendarDate;
  endedOn: CalendarDate;
  capacity: number;
  recurrenceGroupId?: string | null;
  createdById: number;
};

/**
 * 수업 일정 — 특정 날짜·시간에 열리는 수업 하나. 강사 1명, 개인 수업은 정원 1.
 * 시각은 KST 기준 `YYYY-MM-DD HH:mm:ss` 문자열이라 문자열 비교로 겹침을 판단할 수 있다.
 */
@Entity()
@Index(['instructorId', 'startedOn'])
@Index(['startedOn'])
export class ClassSession extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'enum', enum: ClassType, comment: '수업 종류' })
  classType: ClassType;

  @Column({ comment: '수업명' })
  title: string;

  @Column({ comment: '배정 강사 (강사 프로필 id)' })
  instructorId: number;

  @ManyToOne(() => Instructor, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'instructorId' })
  instructor?: Instructor;

  @Column({ type: 'varchar', length: 30, comment: '시작 일시 (YYYY-MM-DD HH:mm:ss, KST)' })
  startedOn: CalendarDate;

  @Column({ type: 'varchar', length: 30, comment: '종료 일시 (YYYY-MM-DD HH:mm:ss, KST)' })
  endedOn: CalendarDate;

  @Column({ type: 'int', comment: '정원 (개인 수업은 1)' })
  capacity: number;

  @Column({ type: 'enum', enum: ClassSessionStatus, default: ClassSessionStatus.SCHEDULED })
  status: ClassSessionStatus;

  @Column({ type: 'varchar', length: 36, nullable: true, comment: '매주 반복 생성으로 함께 만든 묶음 키' })
  recurrenceGroupId?: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true, comment: '취소 사유' })
  canceledReason?: string | null;

  @Column({ comment: '만든 직원' })
  createdById: number;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'createdById' })
  createdByStaff?: Staff;

  private constructor(args: Ctor) {
    super();

    if (args) {
      Object.assign(this, args);
      this.status = ClassSessionStatus.SCHEDULED;
    }
  }

  static of(args: Ctor) {
    return new ClassSession(args);
  }

  /**
   * 화면에 보여 줄 상태. 예정 상태라도 종료 시각이 지났으면 '종료'다.
   */
  currentStatus(now: CalendarDate) {
    if (this.status === ClassSessionStatus.SCHEDULED && this.endedOn <= now) {
      return ClassSessionStatus.FINISHED;
    }

    return this.status;
  }

  overlaps(other: { startedOn: string; endedOn: string }) {
    return this.startedOn < other.endedOn && other.startedOn < this.endedOn;
  }

  changeInstructor(instructorId: number) {
    this.instructorId = instructorId;
  }

  cancel({ reason, now }: { reason: string; now: CalendarDate }) {
    if (this.currentStatus(now) !== ClassSessionStatus.SCHEDULED) {
      throw new ClassSessionNotCancelableException({ id: this.id });
    }

    this.status = ClassSessionStatus.CANCELED;
    this.canceledReason = reason;
  }
}

import { DddBaseAggregate } from '@libs/ddd';
import type { CalendarDate } from '@libs/types';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ClassSession } from '@modules/class-session/domain/class-session.entity';
import { Member } from '@modules/member/domain/member.entity';
import { Membership } from '@modules/member/domain/membership.entity';
import { Staff } from '@modules/staff/domain/staff.entity';
import { ReservationNotCancelableException, ReservationInvalidAttendanceException } from './exception';

export enum ReservationStatus {
  RESERVED = 'reserved',
  CANCELED = 'canceled',
  ATTENDED = 'attended',
  ABSENT = 'absent',
}

export enum ReservationCancelReason {
  MEMBER = 'member',
  STAFF = 'staff',
  SESSION_CANCELED = 'session_canceled',
  REFUNDED = 'refunded',
}

/** 수업 자리를 차지하는 예약 상태 */
export const SEAT_TAKING_STATUSES = [ReservationStatus.RESERVED, ReservationStatus.ATTENDED, ReservationStatus.ABSENT];

/**
 * 예약 — 회원이 수업 일정 하나를 잡은 것. 고객 웹에서 직접 하거나 직원이 대리 예약한다.
 */
@Entity()
@Index(['classSessionId', 'status'])
@Index(['memberId'])
@Index(['membershipId'])
export class Reservation extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  classSessionId: number;

  @ManyToOne(() => ClassSession, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'classSessionId' })
  classSession?: ClassSession;

  @Column()
  memberId: number;

  @ManyToOne(() => Member, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'memberId' })
  member?: Member;

  @Column({ comment: '차감한 회원권' })
  membershipId: number;

  @ManyToOne(() => Membership, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'membershipId' })
  membership?: Membership;

  @Column({ type: 'enum', enum: ReservationStatus, default: ReservationStatus.RESERVED })
  status: ReservationStatus;

  @Column({ type: 'int', nullable: true, comment: '대리 예약한 직원 (고객 웹 예약이면 비어 있음)' })
  reservedById?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'reservedById' })
  reservedBy?: Staff;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: 'QR 체크인 시각' })
  checkedInOn?: CalendarDate | null;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: '취소 시각' })
  canceledOn?: CalendarDate | null;

  @Column({ type: 'int', nullable: true, comment: '취소한 직원 (회원 본인 취소면 비어 있음)' })
  canceledById?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'canceledById' })
  canceledBy?: Staff;

  @Column({ type: 'enum', enum: ReservationCancelReason, nullable: true })
  cancelReason?: ReservationCancelReason | null;

  @Column({ type: 'boolean', default: false, comment: '취소 시 회원권 횟수를 돌려줬는지' })
  countRestored: boolean;

  static of(args: { classSessionId: number; memberId: number; membershipId: number; reservedById: number | null }) {
    const reservation = new Reservation();
    Object.assign(reservation, args);
    reservation.status = ReservationStatus.RESERVED;
    reservation.countRestored = false;
    return reservation;
  }

  cancel(args: { now: CalendarDate; staffId: number | null; reason: ReservationCancelReason; restoreCount: boolean }) {
    if (this.status !== ReservationStatus.RESERVED) {
      throw new ReservationNotCancelableException({ id: this.id });
    }

    this.status = ReservationStatus.CANCELED;
    this.canceledOn = args.now;
    this.canceledById = args.staffId;
    this.cancelReason = args.reason;
    this.countRestored = args.restoreCount;
  }

  /** 출석 보정 — 예약됨·출석·결석 사이만 (취소된 예약은 보정할 수 없다) */
  correctAttendance(status: ReservationStatus.ATTENDED | ReservationStatus.ABSENT) {
    if (this.status === ReservationStatus.CANCELED || this.status === status) {
      throw new ReservationInvalidAttendanceException({ from: this.status, to: status });
    }

    const from = this.status;
    this.status = status;
    return from;
  }
}

import { DddBaseAggregate } from '@libs/ddd';
import type { CalendarDate } from '@libs/types';
import dayjs from 'dayjs';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from '@modules/staff/domain/staff.entity';
import { Membership } from './membership.entity';

export enum MembershipHoldingStatus {
  HOLDING = 'holding',
  RELEASED = 'released',
  ENDED = 'ended',
}

/** 홀딩 한 번에 허용하는 일수 (기획 확정) */
export const HOLDING_MAX_DAYS = 30;

/**
 * 홀딩 — 회원권 사용을 잠시 멈추고 그만큼 만료일을 미루는 것. 날짜는 YYYY-MM-DD, 종료일 포함.
 */
@Entity()
@Index(['membershipId'])
export class MembershipHolding extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  membershipId: number;

  @ManyToOne(() => Membership, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'membershipId' })
  membership?: Membership;

  @Column({ type: 'varchar', length: 30, comment: '홀딩 시작일 (YYYY-MM-DD)' })
  startedOn: CalendarDate;

  @Column({ type: 'varchar', length: 30, comment: '홀딩 종료일 (YYYY-MM-DD, 포함)' })
  endedOn: CalendarDate;

  @Column({ type: 'int', comment: '홀딩 일수 (만료일을 이만큼 늦춘다)' })
  days: number;

  @Column({ type: 'enum', enum: MembershipHoldingStatus, default: MembershipHoldingStatus.HOLDING })
  status: MembershipHoldingStatus;

  @Column({ type: 'varchar', length: 200, nullable: true, comment: '홀딩 사유' })
  reason?: string | null;

  @Column({ comment: '홀딩한 직원' })
  createdById: number;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'createdById' })
  createdByStaff?: Staff;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: '조기 해제일 (YYYY-MM-DD)' })
  releasedOn?: CalendarDate | null;

  @Column({ type: 'int', nullable: true, comment: '해제한 직원' })
  releasedById?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'releasedById' })
  releasedBy?: Staff;

  static of(args: {
    membershipId: number;
    startedOn: string;
    days: number;
    reason?: string | null;
    createdById: number;
  }) {
    const holding = new MembershipHolding();
    holding.membershipId = args.membershipId;
    holding.startedOn = args.startedOn as CalendarDate;
    holding.days = args.days;
    holding.endedOn = dayjs(args.startedOn)
      .add(args.days - 1, 'day')
      .format('YYYY-MM-DD') as CalendarDate;
    holding.reason = args.reason?.trim() || null;
    holding.createdById = args.createdById;
    holding.status = MembershipHoldingStatus.HOLDING;
    return holding;
  }

  /** 오늘 기준 상태 — 홀딩이 걸린 채 종료일이 지났으면 기간 종료 */
  currentStatus(today: string) {
    if (this.status === MembershipHoldingStatus.HOLDING && this.endedOn < today) {
      return MembershipHoldingStatus.ENDED;
    }

    return this.status;
  }

  covers(date: string) {
    return this.status === MembershipHoldingStatus.HOLDING && this.startedOn <= date && date <= this.endedOn;
  }

  overlaps(startedOn: string, endedOn: string) {
    return this.status === MembershipHoldingStatus.HOLDING && this.startedOn <= endedOn && startedOn <= this.endedOn;
  }

  /**
   * 조기 해제. 쓰지 않은 일수(오늘 포함 이후)를 돌려준다 — 그만큼 만료일을 앞당긴다.
   * 시작 전이면 홀딩 전체를 취소한 것과 같다.
   */
  release({ today, staffId }: { today: string; staffId: number }) {
    const unusedDays = this.startedOn > today ? this.days : dayjs(this.endedOn).diff(dayjs(today), 'day') + 1;

    this.status = MembershipHoldingStatus.RELEASED;
    this.releasedOn = today as CalendarDate;
    this.releasedById = staffId;

    return Math.max(0, unusedDays);
  }
}

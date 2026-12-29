import { DddBaseAggregate } from '@libs/ddd';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from '@modules/staff/domain/staff.entity';
import { Membership } from './membership.entity';

type Ctor = {
  membershipId: number;
  delta: number;
  beforeCount: number;
  afterCount: number;
  reason: string;
  adjustedById: number;
};

/**
 * 회원권 조정 이력 — 직원이 잔여 횟수를 직접 바꾼 기록 (누가·언제·왜).
 */
@Entity()
@Index(['membershipId'])
export class MembershipAdjustment extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  membershipId: number;

  @ManyToOne(() => Membership, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'membershipId' })
  membership?: Membership;

  @Column({ type: 'int', comment: '증감 횟수' })
  delta: number;

  @Column({ type: 'int' })
  beforeCount: number;

  @Column({ type: 'int' })
  afterCount: number;

  @Column({ type: 'varchar', length: 200, comment: '조정 사유' })
  reason: string;

  @Column()
  adjustedById: number;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'adjustedById' })
  adjustedBy?: Staff;

  private constructor(args: Ctor) {
    super();

    if (args) {
      Object.assign(this, args);
    }
  }

  static of(args: Ctor) {
    return new MembershipAdjustment(args);
  }
}

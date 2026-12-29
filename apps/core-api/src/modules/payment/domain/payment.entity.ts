import { DddBaseAggregate } from '@libs/ddd';
import type { CalendarDate } from '@libs/types';
import { randomUUID } from 'node:crypto';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Member } from '@modules/member/domain/member.entity';
import { Membership } from '@modules/member/domain/membership.entity';
import { MembershipProduct } from '@modules/membership-product/domain/membership-product.entity';
import { Staff } from '@modules/staff/domain/staff.entity';
import { PaymentNotRefundableException } from './exception';

export enum PaymentMethod {
  TOSS = 'toss',
  ONSITE = 'onsite',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

/**
 * 결제 — 회원권 구매 결제. 고객 웹 토스 테스트 결제 또는 데스크 현장 결제 기록.
 */
@Entity()
@Index(['memberId'])
@Index(['membershipId'])
export class Payment extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  memberId: number;

  @ManyToOne(() => Member, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'memberId' })
  member?: Member;

  @Column()
  productId: number;

  @ManyToOne(() => MembershipProduct, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'productId' })
  product?: MembershipProduct;

  @Column({ type: 'int', nullable: true, comment: '결제 완료로 생긴 회원권' })
  membershipId?: number | null;

  @ManyToOne(() => Membership, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'membershipId' })
  membership?: Membership;

  @Column({ type: 'enum', enum: PaymentMethod })
  method: PaymentMethod;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @Column({ type: 'int', comment: '결제 금액(원)' })
  amount: number;

  @Column({ type: 'varchar', length: 64, unique: true, comment: '주문 번호' })
  orderId: string;

  @Column({ type: 'varchar', length: 200, nullable: true, comment: '토스 결제 키' })
  paymentKey?: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: '결제 완료 시각' })
  paidOn?: CalendarDate | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  failureReason?: string | null;

  @Column({ type: 'int', nullable: true, comment: '환불 금액 = 결제 금액 × 잔여/전체 (원 단위 내림)' })
  refundedAmount?: number | null;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: '환불 시각' })
  refundedOn?: CalendarDate | null;

  @Column({ type: 'int', nullable: true, comment: '환불 처리 직원' })
  refundedById?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'refundedById' })
  refundedBy?: Staff;

  @Column({ type: 'varchar', length: 200, nullable: true })
  refundReason?: string | null;

  @Column({ type: 'int', nullable: true, comment: '현장 결제를 기록한 직원' })
  recordedById?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'recordedById' })
  recordedBy?: Staff;

  /** 데스크 현장 결제 기록 (바로 완료) */
  static onsite(args: {
    memberId: number;
    productId: number;
    membershipId: number;
    amount: number;
    staffId: number;
    now: CalendarDate;
  }) {
    const payment = new Payment();
    payment.memberId = args.memberId;
    payment.productId = args.productId;
    payment.membershipId = args.membershipId;
    payment.amount = args.amount;
    payment.method = PaymentMethod.ONSITE;
    payment.status = PaymentStatus.PAID;
    payment.orderId = `ON-${randomUUID()}`;
    payment.paidOn = args.now;
    payment.recordedById = args.staffId;
    return payment;
  }

  /**
   * 사용한 횟수만큼 뺀 환불 금액 (원 단위 내림). 기획 확정: 결제 금액 × 잔여 / 전체.
   */
  static refundAmountOf(amount: number, remainingCount: number, totalCount: number) {
    if (totalCount <= 0) return 0;
    return Math.floor((amount * Math.max(0, remainingCount)) / totalCount);
  }

  refund(args: { amount: number; now: CalendarDate; staffId: number; reason: string }) {
    if (this.status !== PaymentStatus.PAID) {
      throw new PaymentNotRefundableException({ id: this.id, status: this.status });
    }

    this.status = PaymentStatus.REFUNDED;
    this.refundedAmount = args.amount;
    this.refundedOn = args.now;
    this.refundedById = args.staffId;
    this.refundReason = args.reason.trim();
  }
}

import { DddBaseAggregate } from '@libs/ddd';
import dayjs from 'dayjs';
import { ClassType } from '@libs/enums';
import type { CalendarDate } from '@libs/types';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from '@modules/staff/domain/staff.entity';
import { MembershipProduct } from '@modules/membership-product/domain/membership-product.entity';
import { Member } from './member.entity';
import { MembershipAdjustmentReasonRequiredException, MembershipInvalidAdjustmentException } from './exception';

export enum MembershipStatus {
  ACTIVE = 'active',
  HOLDING = 'holding',
  EXPIRED = 'expired',
  EXHAUSTED = 'exhausted',
  REFUNDED = 'refunded',
}

export enum PaymentMethod {
  ONSITE = 'onsite',
  TOSS = 'toss',
}

type Ctor = {
  memberId: number;
  product: MembershipProduct;
  startedOn: CalendarDate;
  expiredOn: CalendarDate;
  paidAmount: number;
  issuedById: number;
};

/**
 * 회원권 — 상품 조건(수업 종류·횟수)을 등록 시점 값으로 복사해 두고 잔여 횟수·만료일을 관리한다.
 */
@Entity()
@Index(['memberId'])
export class Membership extends DddBaseAggregate {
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

  @Column({ comment: '등록 시점 상품명' })
  productName: string;

  @Column({ type: 'enum', enum: ClassType, comment: '등록 시점 상품 수업 종류' })
  classType: ClassType;

  @Column({ type: 'int', comment: '등록 시점 상품 횟수' })
  totalCount: number;

  @Column({ type: 'int', comment: '잔여 횟수 (0 이상)' })
  remainingCount: number;

  @Column({ type: 'varchar', length: 30, comment: '시작일 (YYYY-MM-DD)' })
  startedOn: CalendarDate;

  @Column({ type: 'varchar', length: 30, comment: '만료일 (YYYY-MM-DD, 이 날까지 사용 가능)' })
  expiredOn: CalendarDate;

  @Column({ type: 'enum', enum: MembershipStatus, default: MembershipStatus.ACTIVE })
  status: MembershipStatus;

  @Column({ type: 'int', comment: '결제 금액(원)' })
  paidAmount: number;

  @Column({ type: 'enum', enum: PaymentMethod, default: PaymentMethod.ONSITE })
  paymentMethod: PaymentMethod;

  @Column({ type: 'int', nullable: true, comment: '등록 처리 직원' })
  issuedById?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'issuedById' })
  issuedBy?: Staff;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: '환불로 정리된 시각 (YYYY-MM-DD HH:mm:ss)' })
  refundedOn?: CalendarDate | null;

  private constructor(args: Ctor) {
    super();

    if (args) {
      this.memberId = args.memberId;
      this.productId = args.product.id;
      this.productName = args.product.name;
      this.classType = args.product.classType;
      this.totalCount = args.product.totalCount;
      this.remainingCount = args.product.totalCount;
      this.startedOn = args.startedOn;
      this.expiredOn = args.expiredOn;
      this.paidAmount = args.paidAmount;
      this.paymentMethod = PaymentMethod.ONSITE;
      this.issuedById = args.issuedById;
      this.status = MembershipStatus.ACTIVE;
    }
  }

  static of(args: Ctor) {
    return new Membership(args);
  }

  /**
   * 오늘 기준 상태. 환불 > 홀딩(오늘이 홀딩 기간) > 만료(만료일 경과) > 소진(잔여 0) > 사용 중.
   */
  currentStatus(today: CalendarDate, isHolding = false) {
    if (this.status === MembershipStatus.REFUNDED) {
      return MembershipStatus.REFUNDED;
    }

    if (isHolding || this.status === MembershipStatus.HOLDING) {
      return MembershipStatus.HOLDING;
    }

    if (this.expiredOn < today) {
      return MembershipStatus.EXPIRED;
    }

    return this.remainingCount === 0 ? MembershipStatus.EXHAUSTED : MembershipStatus.ACTIVE;
  }

  /**
   * 잔여 횟수를 직접 바꾼다. 0 미만은 안 되고, 사유는 필수.
   */
  adjust({ delta, reason }: { delta: number; reason: string }) {
    if (!reason?.trim()) {
      throw new MembershipAdjustmentReasonRequiredException();
    }

    const before = this.remainingCount;
    const after = before + delta;

    if (!Number.isInteger(delta) || delta === 0 || after < 0) {
      throw new MembershipInvalidAdjustmentException({ before, delta });
    }

    this.remainingCount = after;

    if (this.status !== MembershipStatus.HOLDING) {
      this.status = after === 0 ? MembershipStatus.EXHAUSTED : MembershipStatus.ACTIVE;
    }

    return { before, after };
  }

  /** 예약으로 1회 차감 */
  deduct() {
    if (this.remainingCount <= 0) {
      throw new MembershipInvalidAdjustmentException({ before: this.remainingCount, delta: -1 });
    }

    this.remainingCount -= 1;
    if (this.remainingCount === 0 && this.status === MembershipStatus.ACTIVE) {
      this.status = MembershipStatus.EXHAUSTED;
    }
  }

  /** 예약 취소로 1회 복구 */
  restore() {
    this.remainingCount += 1;
    if (this.status === MembershipStatus.EXHAUSTED) {
      this.status = MembershipStatus.ACTIVE;
    }
  }

  /** 홀딩으로 만료일을 늦추거나(+) 조기 해제로 앞당긴다(-) */
  shiftExpiry(days: number) {
    this.expiredOn = dayjs(this.expiredOn).add(days, 'day').format('YYYY-MM-DD') as CalendarDate;
  }

  isRefunded() {
    return this.status === MembershipStatus.REFUNDED;
  }

  refund(now: CalendarDate) {
    this.status = MembershipStatus.REFUNDED;
    this.refundedOn = now;
  }
}

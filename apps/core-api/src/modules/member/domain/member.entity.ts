import { DddBaseAggregate } from '@libs/ddd';
import type { CalendarDate } from '@libs/types';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

type Ctor = {
  customerId?: number | null;
  name: string;
  phoneNumber: string;
  sourceConsultationId?: number | null;
  registeredOn: CalendarDate;
};

/**
 * 회원 — 회원권을 등록한 고객. 고객 웹 계정이 있으면 연결하고(고객 1명 = 회원 1명),
 * 없으면 센터가 직접 등록한 회원으로 둔다.
 */
@Entity()
export class Member extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', unique: true, nullable: true, comment: '고객 ID (고객 웹 계정이 없으면 비어 있음)' })
  customerId?: number | null;

  @Column()
  name: string;

  @Column()
  phoneNumber: string;

  @Column({ type: 'text', nullable: true, comment: '직원용 메모 (부상 이력 등)' })
  memo?: string | null;

  @Column({ type: 'int', nullable: true, comment: '등록으로 이어진 상담 신청' })
  sourceConsultationId?: number | null;

  @Column({ type: 'varchar', length: 30, comment: '최초 등록일 (YYYY-MM-DD)' })
  registeredOn: CalendarDate;

  private constructor(args: Ctor) {
    super();

    if (args) {
      Object.assign(this, args);
    }
  }

  static of(args: Ctor) {
    return new Member(args);
  }

  changeMemo(memo: string | null) {
    this.memo = memo?.trim() || null;
  }

  /** 목록용 가린 번호 (010-****-5678) */
  get maskedPhoneNumber() {
    const digits = (this.phoneNumber ?? '').replace(/\D/g, '');

    if (digits.length < 8) {
      return digits ? '*'.repeat(digits.length) : null;
    }

    return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
  }
}

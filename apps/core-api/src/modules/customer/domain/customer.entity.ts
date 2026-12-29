import { DddBaseAggregate } from '@libs/ddd';
import type { CalendarDate } from '@libs/types';
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity()
export class Customer extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, comment: '카카오 고유 ID(식별자)' })
  kakaoId: string;

  @Column()
  name: string;

  @Column({
    type: 'varchar',
    length: 20,
    nullable: true,
    comment: '휴대폰 번호 (본인 및 관리자만 열람 가능, 미입력 가능)',
  })
  phoneNumber?: string | null;

  @Column({ type: 'varchar', length: 30, comment: '개인정보 수집 동의 시각' })
  privacyAgreedOn: CalendarDate;

  /**
   * 목록용으로 가운데 자리를 가린 휴대폰 번호 (010-****-5678). 번호가 없으면 null.
   */
  get maskedPhoneNumber() {
    const digits = (this.phoneNumber ?? '').replace(/\D/g, '');

    if (!digits) {
      return null;
    }

    if (digits.length < 8) {
      return '*'.repeat(digits.length);
    }

    return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
  }
}

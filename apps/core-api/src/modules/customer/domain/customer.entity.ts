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

  @Column({
    type: 'varchar',
    length: 30,
    nullable: true,
    comment: '개인정보 수집 동의 시각 (첫 로그인 직후엔 비어 있다)',
  })
  privacyAgreedOn?: CalendarDate | null;

  /** 카카오로 처음 로그인한 고객. 휴대폰 번호·개인정보 동의는 정보 확인 화면에서 받는다 */
  static ofKakao({ kakaoId, name }: { kakaoId: string; name: string }) {
    const customer = new Customer();
    customer.kakaoId = kakaoId;
    customer.name = name.trim().slice(0, 30) || '고객';
    customer.phoneNumber = null;
    customer.privacyAgreedOn = null;
    return customer;
  }

  /** 정보 확인이 필요한지 — 휴대폰 번호나 개인정보 동의가 없으면 신청할 수 없다 */
  get needsProfile() {
    return !this.phoneNumber || !this.privacyAgreedOn;
  }

  updateProfile({
    name,
    phoneNumber,
    agreePrivacy,
    now,
  }: {
    name: string;
    phoneNumber: string;
    agreePrivacy?: boolean;
    now: CalendarDate;
  }) {
    this.name = name.trim();
    this.phoneNumber = Customer.normalizePhone(phoneNumber);
    if (agreePrivacy && !this.privacyAgreedOn) {
      this.privacyAgreedOn = now;
    }
  }

  /** 01012345678 → 010-1234-5678 */
  static normalizePhone(phone: string) {
    const d = phone.replace(/\D/g, '');
    return d.length === 11
      ? `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`
      : d.length === 10
        ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`
        : phone;
  }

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

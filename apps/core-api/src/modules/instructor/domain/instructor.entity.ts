import { DddBaseAggregate } from '@libs/ddd';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from '@modules/staff/domain/staff.entity';

type Ctor = {
  staffId: number;
  name: string;
  profileImageUrl?: string;
  career: string;
  specialties: string[];
  introduction: string;
};

@Entity()
export class Instructor extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, comment: '강사의 직원 ID' })
  staffId: number;

  /** 강사 1명 = 강사 역할 직원 1명 (staffId 유일 + 외래 키) */
  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', onUpdate: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'staffId' })
  staff?: Staff;

  @Column({ comment: '웹사이트에서 보여지는 강사 이름' })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true, comment: '강사 프로필 사진 URL' })
  profileImageUrl?: string | null;

  @Column({ type: 'text', comment: '경력' })
  career: string;

  @Column({ type: 'simple-array', comment: '전문 분야 (예: 재활, 체형 교정)' })
  specialties: string[];

  @Column({ type: 'text', comment: '강사 소개 및 자기 소개' })
  introduction: string;

  @Column({ type: 'boolean', comment: '공개 여부' })
  isPublic: boolean;

  private constructor(args: Ctor) {
    super();

    if (args) {
      this.staffId = args.staffId;
      this.name = args.name;
      this.profileImageUrl = args.profileImageUrl;
      this.career = args.career;
      this.specialties = args.specialties;
      this.introduction = args.introduction;

      // NOTE: 기본값은 비공개 상태여야한다.
      this.isPublic = false;
    }
  }

  static of(args: Ctor) {
    return new Instructor(args);
  }

  changePublic(isPublic: boolean) {
    this.isPublic = isPublic;
  }

  /**
   * 고객 웹에 보이는 소개 내용을 바꾼다. 사진은 changeProfileImage로 따로 바꾼다.
   */
  updateProfile(args: { name: string; career: string; specialties: string[]; introduction: string }) {
    this.name = args.name;
    this.career = args.career;
    // NOTE: 공백·중복을 정리해 저장한다.
    this.specialties = [...new Set(args.specialties.map((specialty) => specialty.trim()).filter(Boolean))];
    this.introduction = args.introduction;
  }

  /**
   * 고객 웹에 보여 주기엔 아직 비어 있는 프로필 (소개글이나 전문 분야가 없음).
   */
  needsWriting() {
    return !this.introduction?.trim() || !this.specialties?.length;
  }

  changeProfileImage(profileImageUrl: string | null) {
    this.profileImageUrl = profileImageUrl;
  }
}

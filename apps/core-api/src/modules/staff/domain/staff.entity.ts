import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { DddBaseAggregate } from '@libs/ddd';
import type { CalendarDate } from '@libs/types';
import { stripUndefined } from '@libs/utils';
import { compareSync, hashSync } from 'bcrypt';
import { today } from '@libs/date';
import { StaffAlreadyExitedException, StaffNotExitedException } from './exception';

export enum StaffRole {
  ADMIN = 'admin',
  INSTRUCTOR = 'instructor',
}

export enum StaffStatus {
  READY = 'ready',
  ACTIVE = 'active',
  EXITED = 'exited',
}

type Ctor = {
  email: string;
  password: string;
  name: string;
  role: StaffRole;
};

@Entity()
export class Staff extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, comment: '로그인 아이디' })
  email: string;

  @Column({ comment: '비밀번호' })
  password: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: StaffRole })
  role: StaffRole;

  @Column({ type: 'enum', enum: StaffStatus })
  status: StaffStatus;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: '마지막 로그인 일시 (YYYY-MM-DD HH:mm:ss)' })
  lastLoginOn?: CalendarDate | null;

  @Column({ type: 'varchar', length: 30, nullable: true, comment: '탈퇴 일시 (YYYY-MM-DD HH:mm:ss)' })
  exitedOn?: CalendarDate | null;

  private constructor(args: Ctor) {
    super();

    if (args) {
      this.email = args.email;
      this.password = this.hashPassword(args.password);
      this.name = args.name;
      this.role = args.role;

      // NOTE: 직원 생성 시 기본 상태는 READY 상태입니다.
      this.status = StaffStatus.READY;
    }
  }

  static of(args: Ctor) {
    return new Staff(args);
  }

  private hashPassword(password: string) {
    return hashSync(password, 10);
  }

  isCorrectPassword(plainPassword: string) {
    return compareSync(plainPassword, this.password);
  }

  update(args: { name?: string; lastLoginOn?: string }) {
    const changed = stripUndefined(args);

    if (changed) {
      Object.assign(this, changed);
    }
  }

  changePassword(newPassword: string) {
    const hashedPassword = this.hashPassword(newPassword);

    this.password = hashedPassword;
  }

  activate() {
    this.status = StaffStatus.ACTIVE;
  }

  isReady() {
    return this.status === StaffStatus.READY;
  }

  isExited() {
    return this.status === StaffStatus.EXITED;
  }

  exit() {
    if (this.isExited()) {
      throw new StaffAlreadyExitedException({ id: this.id });
    }

    this.status = StaffStatus.EXITED;
    this.exitedOn = today('YYYY-MM-DD HH:mm:ss');
  }

  /**
   * 퇴사 → 활성. 연결된 강사 프로필 공개는 관리자가 따로 켠다.
   */
  reinstate() {
    if (!this.isExited()) {
      throw new StaffNotExitedException({ id: this.id });
    }

    this.status = StaffStatus.ACTIVE;
    this.exitedOn = null;
  }
}

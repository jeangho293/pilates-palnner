import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { DddBaseAggregate } from '@libs/ddd';
import type { CalendarDate } from '@libs/types';
import { stripUndefined } from '@libs/utils';
import { compareSync, hashSync } from 'bcrypt';
import { NotCorrectPasswordException } from './exception';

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

  verifyPassword(plainPassword: string) {
    if (!compareSync(plainPassword, this.password)) {
      throw new NotCorrectPasswordException({ email: this.email });
    }
  }

  update(args: { name?: string; password?: string; lastLoginOn?: string }) {
    const changed = stripUndefined(args);

    if (changed) {
      Object.assign(this, changed);
    }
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
}

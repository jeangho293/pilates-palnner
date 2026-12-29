import { DddBaseAggregate } from '@libs/ddd';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from '@modules/staff/domain/staff.entity';

export const DEFAULT_CANCEL_DEADLINE_HOURS = 3;

/**
 * 센터 설정 — 단일 센터라 한 행만 둔다.
 */
@Entity()
export class CenterSetting extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'int',
    default: DEFAULT_CANCEL_DEADLINE_HOURS,
    comment: '수업 시작 몇 시간 전까지 취소해야 횟수가 돌아오는지',
  })
  cancelDeadlineHours: number;

  @Column({ type: 'int', nullable: true, comment: '마지막으로 바꾼 직원' })
  updatedById?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'updatedById' })
  updatedByStaff?: Staff;

  static default() {
    const setting = new CenterSetting();
    setting.cancelDeadlineHours = DEFAULT_CANCEL_DEADLINE_HOURS;
    return setting;
  }

  changeCancelDeadline({ hours, staffId }: { hours: number; staffId: number }) {
    this.cancelDeadlineHours = hours;
    this.updatedById = staffId;
  }
}

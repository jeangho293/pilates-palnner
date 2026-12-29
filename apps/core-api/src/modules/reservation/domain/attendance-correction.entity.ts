import { DddBaseAggregate } from '@libs/ddd';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from '@modules/staff/domain/staff.entity';
import { Reservation, ReservationStatus } from './reservation.entity';

/** 출석 보정 — 직원이 예약의 출석·결석을 직접 바로잡은 기록 */
@Entity()
@Index(['reservationId'])
export class AttendanceCorrection extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  reservationId: number;

  @ManyToOne(() => Reservation, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'reservationId' })
  reservation?: Reservation;

  @Column({ type: 'enum', enum: ReservationStatus })
  fromStatus: ReservationStatus;

  @Column({ type: 'enum', enum: ReservationStatus })
  toStatus: ReservationStatus;

  @Column({ comment: '보정한 직원' })
  correctedById: number;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'correctedById' })
  correctedBy?: Staff;

  @Column({ type: 'varchar', length: 200, nullable: true, comment: '보정 메모' })
  reason?: string | null;

  static of(args: {
    reservationId: number;
    fromStatus: ReservationStatus;
    toStatus: ReservationStatus;
    correctedById: number;
    reason?: string | null;
  }) {
    const correction = new AttendanceCorrection();
    Object.assign(correction, { ...args, reason: args.reason?.trim() || null });
    return correction;
  }
}

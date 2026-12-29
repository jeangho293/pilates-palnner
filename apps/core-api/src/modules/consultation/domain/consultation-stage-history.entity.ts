import { DddBaseAggregate } from '@libs/ddd';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from '@modules/staff/domain/staff.entity';
import { Consultation, ConsultationStage } from './consultation.entity';

/** 상담 단계 이력 — 누가 언제 어느 단계로 옮겼는지 (최초 접수 포함) */
@Entity()
@Index(['consultationId'])
export class ConsultationStageHistory extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  consultationId: number;

  @ManyToOne(() => Consultation, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'consultationId' })
  consultation?: Consultation;

  @Column({ type: 'enum', enum: ConsultationStage, nullable: true, comment: '이전 단계 (최초 접수면 비어 있음)' })
  fromStage?: ConsultationStage | null;

  @Column({ type: 'enum', enum: ConsultationStage })
  toStage: ConsultationStage;

  @Column({ type: 'int', nullable: true, comment: '변경 직원 (고객 웹 접수면 비어 있음)' })
  changedById?: number | null;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'changedById' })
  changedBy?: Staff;

  @Column({ type: 'varchar', length: 200, nullable: true, comment: '이탈 사유 등' })
  reason?: string | null;

  static of(args: {
    consultationId: number;
    fromStage: ConsultationStage | null;
    toStage: ConsultationStage;
    changedById: number | null;
    reason?: string | null;
  }) {
    const history = new ConsultationStageHistory();
    Object.assign(history, args);
    return history;
  }
}

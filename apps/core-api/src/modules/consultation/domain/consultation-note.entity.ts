import { DddBaseAggregate } from '@libs/ddd';
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Staff } from '@modules/staff/domain/staff.entity';
import { Consultation } from './consultation.entity';

/** 상담 메모 — 통화·상담 기록 (작성 직원·시각) */
@Entity()
@Index(['consultationId'])
export class ConsultationNote extends DddBaseAggregate {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  consultationId: number;

  @ManyToOne(() => Consultation, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'consultationId' })
  consultation?: Consultation;

  @Column({ comment: '작성 직원' })
  authorId: number;

  @ManyToOne(() => Staff, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'authorId' })
  author?: Staff;

  @Column({ type: 'text' })
  content: string;

  static of(args: { consultationId: number; authorId: number; content: string }) {
    const note = new ConsultationNote();
    Object.assign(note, { ...args, content: args.content.trim() });
    return note;
  }
}

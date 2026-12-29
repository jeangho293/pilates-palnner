import { Customer } from '@modules/customer/domain/customer.entity';
import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { Brackets, In, Not } from 'typeorm';
import { checkInValue, stripUndefined } from '@libs/utils';
import { Consultation, ConsultationChannel, TRIAL_BOOKED_STAGES } from '../domain/consultation.entity';
import { ConsultationNote } from '../domain/consultation-note.entity';
import { ConsultationStageHistory } from '../domain/consultation-stage-history.entity';

@Injectable()
export class ConsultationRepository extends DddRepository<Consultation> {
  entityClass = Consultation;

  async find(conditions: { ids?: number[] }) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({ id: checkInValue(conditions.ids) }),
    });
  }

  /** 보드에 올릴 카드 (최근 접수순) */
  /** 고객의 상담 신청 (최근 것부터) */
  async findByCustomer(customerId: number) {
    return this.entityManager.find(this.entityClass, { where: { customerId }, order: { id: 'DESC' } });
  }

  /** 같은 고객의 동시 신청을 줄 세우려고 고객 행을 잠근다 (트랜잭션 안에서) */
  async lockCustomer(customerId: number) {
    await this.entityManager.findOne(Customer, { where: { id: customerId }, lock: { mode: 'pessimistic_write' } });
  }

  async findForBoard(conditions: { keyword?: string; assigneeId?: number; channel?: ConsultationChannel }) {
    const query = this.createQueryBuilder('consultation').orderBy('consultation.id', 'DESC');
    const keyword = conditions.keyword?.trim();

    if (keyword) {
      const digits = keyword.replace(/[\s-]/g, '');
      query.andWhere(
        new Brackets((b) => {
          b.where('consultation.name LIKE :name', { name: `%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%` });
          if (/^\d+$/.test(digits)) {
            b.orWhere("REPLACE(consultation.phoneNumber, '-', '') LIKE :phone", { phone: `%${digits}` });
          }
        })
      );
    }

    if (conditions.assigneeId) {
      query.andWhere('consultation.assigneeId = :assigneeId', { assigneeId: conditions.assigneeId });
    }

    if (conditions.channel) {
      query.andWhere('consultation.channel = :channel', { channel: conditions.channel });
    }

    return query.getMany();
  }

  /** 수업 일정의 체험 배정 인원 (excludeId 제외) */
  async countTrialBooked(sessionId: number, excludeId?: number) {
    return this.entityManager.count(this.entityClass, {
      where: stripUndefined({
        trialSessionId: sessionId,
        stage: In(TRIAL_BOOKED_STAGES),
        id: excludeId ? Not(excludeId) : undefined,
      }),
    });
  }
}

@Injectable()
export class ConsultationNoteRepository extends DddRepository<ConsultationNote> {
  entityClass = ConsultationNote;

  async findByConsultation(consultationId: number) {
    return this.entityManager.find(this.entityClass, { where: { consultationId }, order: { id: 'DESC' } });
  }
}

@Injectable()
export class ConsultationStageHistoryRepository extends DddRepository<ConsultationStageHistory> {
  entityClass = ConsultationStageHistory;

  async findByConsultation(consultationId: number) {
    return this.entityManager.find(this.entityClass, { where: { consultationId }, order: { id: 'DESC' } });
  }
}

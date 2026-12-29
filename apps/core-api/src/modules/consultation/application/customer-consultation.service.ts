import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { Transactional } from '@libs/decorators';
import { today } from '@libs/date';
import { Customer } from '@modules/customer/domain/customer.entity';
import { ClassSessionService } from '@modules/class-session/application/class-session.service';
import {
  Consultation,
  ConsultationChannel,
  ConsultationStage,
  TRIAL_BOOKED_STAGES,
} from '../domain/consultation.entity';
import { ConsultationStageHistory } from '../domain/consultation-stage-history.entity';
import { ConsultationInProgressException, CustomerProfileRequiredException } from '../domain/exception';
import { ConsultationRepository, ConsultationStageHistoryRepository } from '../infrastructure/consultation.repository';
import { CustomerConsultationCreateDto } from '../presentation/dto';

/** 끝난 상담 단계 — 이 단계면 다시 신청할 수 있다 */
const CLOSED_STAGES = [ConsultationStage.ENROLLED, ConsultationStage.DROPPED];

/**
 * 고객 웹 상담 신청 — 고객 한 명은 진행 중인 신청을 하나만 가진다 (기획 확정).
 * 접수되면 CRM에 접수 경로 '고객 웹'·단계 '신청'으로 들어간다.
 */
@Injectable()
export class CustomerConsultationService extends DddService {
  constructor(
    private readonly consultationRepository: ConsultationRepository,
    private readonly historyRepository: ConsultationStageHistoryRepository,
    private readonly classSessionService: ClassSessionService
  ) {
    super();
  }

  @Transactional()
  async create({ customer, ...dto }: { customer: Customer } & CustomerConsultationCreateDto) {
    if (customer.needsProfile || !customer.phoneNumber) {
      throw new CustomerProfileRequiredException();
    }

    // NOTE: 같은 고객이 동시에 두 번 눌러도 신청이 하나만 생기게 고객 행을 잠그고 확인한다.
    await this.consultationRepository.lockCustomer(customer.id);
    const existing = await this.consultationRepository.findByCustomer(customer.id);

    if (existing.some((c) => !CLOSED_STAGES.includes(c.stage))) {
      throw new ConsultationInProgressException();
    }

    const consultation = Consultation.of({
      channel: ConsultationChannel.WEB,
      customerId: customer.id,
      name: customer.name,
      phoneNumber: customer.phoneNumber,
      desiredClassType: dto.desiredClassType,
      desiredTimeSlot: dto.desiredTimeSlot.trim(),
      leadSource: dto.leadSource,
      inquiry: dto.inquiry?.trim() || null,
      now: today('YYYY-MM-DD HH:mm:ss'),
    });

    await this.consultationRepository.save([consultation]);
    await this.historyRepository.save([
      ConsultationStageHistory.of({
        consultationId: consultation.id,
        fromStage: null,
        toStage: ConsultationStage.APPLIED,
        changedById: null,
      }),
    ]);

    return { id: consultation.id };
  }

  /** 가장 최근 상담 신청 (없으면 null). 체험 수업이 배정됐으면 수업 일정도 함께 */
  async current({ customer }: { customer: Customer }) {
    const [latest] = await this.consultationRepository.findByCustomer(customer.id);

    if (!latest) {
      return { consultation: null };
    }

    const trial =
      latest.trialSessionId && TRIAL_BOOKED_STAGES.includes(latest.stage)
        ? await this.classSessionService.retrieveForSummary(latest.trialSessionId)
        : null;

    return {
      consultation: {
        id: latest.id,
        stage: latest.stage,
        desiredClassType: latest.desiredClassType,
        desiredTimeSlot: latest.desiredTimeSlot ?? null,
        leadSource: latest.leadSource,
        inquiry: latest.inquiry ?? null,
        createdAt: latest.createdAt,
        stageChangedOn: latest.stageChangedOn,
        inProgress: !CLOSED_STAGES.includes(latest.stage),
        trialSession: trial,
      },
    };
  }
}

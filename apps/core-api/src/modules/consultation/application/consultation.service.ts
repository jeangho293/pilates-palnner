import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import { Transactional } from '@libs/decorators';
import { today } from '@libs/date';
import { Staff } from '@modules/staff/domain/staff.entity';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { StaffNotFoundException } from '@modules/staff/domain/exception';
import { ClassSessionService } from '@modules/class-session/application/class-session.service';
import { ClassSessionStatus } from '@modules/class-session/domain/class-session.entity';
import { MemberService } from '@modules/member/application/member.service';
import { PaymentService } from '@modules/payment/application/payment.service';
import { Consultation, ConsultationChannel, ConsultationStage } from '../domain/consultation.entity';
import { ConsultationNote } from '../domain/consultation-note.entity';
import { ConsultationStageHistory } from '../domain/consultation-stage-history.entity';
import {
  ConsultationEnrollmentRequiredException,
  ConsultationNotFoundException,
  ConsultationNotTrialScheduledException,
  ConsultationTrialSessionRequiredException,
  TrialSessionUnavailableException,
} from '../domain/exception';
import {
  ConsultationNoteRepository,
  ConsultationRepository,
  ConsultationStageHistoryRepository,
} from '../infrastructure/consultation.repository';
import { ConsultationBoardQueryDto, ConsultationCreateDto, ConsultationStageDto } from '../presentation/dto';

const NOW = () => today('YYYY-MM-DD HH:mm:ss');

@Injectable()
export class ConsultationService extends DddService {
  constructor(
    private readonly consultationRepository: ConsultationRepository,
    private readonly noteRepository: ConsultationNoteRepository,
    private readonly historyRepository: ConsultationStageHistoryRepository,
    private readonly staffRepository: StaffRepository,
    private readonly classSessionService: ClassSessionService,
    private readonly memberService: MemberService,
    private readonly paymentService: PaymentService
  ) {
    super();
  }

  /** 전화 상담 직접 등록 — 신청 단계로 시작하고 최초 이력을 남긴다 */
  @Transactional()
  async createByPhone({ staff, ...dto }: { staff: Staff } & ConsultationCreateDto) {
    if (dto.assigneeId) {
      await this.getStaff(dto.assigneeId);
    }

    const consultation = Consultation.of({
      channel: ConsultationChannel.PHONE,
      name: dto.name,
      phoneNumber: dto.phoneNumber,
      desiredClassType: dto.desiredClassType,
      desiredTimeSlot: dto.desiredTimeSlot?.trim() || null,
      leadSource: dto.leadSource,
      inquiry: dto.inquiry?.trim() || null,
      assigneeId: dto.assigneeId ?? null,
      now: NOW(),
    });

    await this.consultationRepository.save([consultation]);
    await this.historyRepository.save([
      ConsultationStageHistory.of({
        consultationId: consultation.id,
        fromStage: null,
        toStage: ConsultationStage.APPLIED,
        changedById: staff.id,
      }),
    ]);

    return { id: consultation.id };
  }

  /** 칸반 보드 카드 — 단계·담당자·체류 시간·체험 수업 */
  async board(query: ConsultationBoardQueryDto) {
    const consultations = await this.consultationRepository.findForBoard(query);

    return { consultations: await this.toCards(consultations) };
  }

  async retrieve({ id }: { id: number }) {
    const consultation = await this.getConsultation(id);
    const [[card], notes, histories] = await Promise.all([
      this.toCards([consultation]),
      this.noteRepository.findByConsultation(id),
      this.historyRepository.findByConsultation(id),
    ]);
    const staffName = await this.staffNames([
      ...notes.map((note) => note.authorId),
      ...histories.map((history) => history.changedById).filter((staffId): staffId is number => !!staffId),
    ]);

    return {
      ...card,
      phoneNumber: consultation.phoneNumber,
      desiredTimeSlot: consultation.desiredTimeSlot ?? null,
      inquiry: consultation.inquiry ?? null,
      customerId: consultation.customerId ?? null,
      notes: notes.map((note) => ({
        id: note.id,
        content: note.content,
        author: { id: note.authorId, name: staffName.get(note.authorId) ?? '-' },
        createdAt: note.createdAt,
      })),
      histories: histories.map((history) => ({
        id: history.id,
        fromStage: history.fromStage ?? null,
        toStage: history.toStage,
        reason: history.reason ?? null,
        changedBy: history.changedById
          ? { id: history.changedById, name: staffName.get(history.changedById) ?? '-' }
          : null,
        createdAt: history.createdAt,
      })),
    };
  }

  async changeAssignee({ id, assigneeId }: { id: number; assigneeId: number | null }) {
    const consultation = await this.getConsultation(id);

    if (assigneeId) {
      await this.getStaff(assigneeId);
    }

    consultation.changeAssignee(assigneeId);

    await this.consultationRepository.save([consultation]);
  }

  async addNote({ staff, id, content }: { staff: Staff; id: number; content: string }) {
    await this.getConsultation(id);

    const note = ConsultationNote.of({ consultationId: id, authorId: staff.id, content });

    await this.noteRepository.save([note]);

    return { id: note.id };
  }

  /**
   * 단계 이동. 체험 예약은 체험 수업 배정, 등록 완료는 회원·회원권 생성을 함께 한다 (한 트랜잭션).
   */
  @Transactional()
  async changeStage({
    staff,
    id,
    stage,
    trialSessionId,
    dropReason,
    enrollment,
  }: { staff: Staff; id: number } & ConsultationStageDto) {
    const consultation = await this.getConsultation(id);

    if (stage === ConsultationStage.TRIAL_SCHEDULED) {
      if (!trialSessionId) {
        throw new ConsultationTrialSessionRequiredException();
      }

      await this.assertTrialAvailable(trialSessionId, consultation.id);
      consultation.assignTrial(trialSessionId);
    }

    if (stage === ConsultationStage.ENROLLED && !enrollment) {
      throw new ConsultationEnrollmentRequiredException();
    }

    const from = consultation.moveTo({ stage, now: NOW(), dropReason });

    if (stage === ConsultationStage.ENROLLED && enrollment) {
      const { member, membership } = await this.memberService.enroll({
        staff,
        customerId: consultation.customerId,
        name: consultation.name,
        phoneNumber: consultation.phoneNumber,
        sourceConsultationId: consultation.id,
        ...enrollment,
      });
      consultation.linkMember(member.id);
      await this.paymentService.recordOnsite({ staff, membership });
    }

    await this.consultationRepository.save([consultation]);
    await this.historyRepository.save([
      ConsultationStageHistory.of({
        consultationId: consultation.id,
        fromStage: from,
        toStage: stage,
        changedById: staff.id,
        reason: stage === ConsultationStage.DROPPED ? consultation.dropReason : null,
      }),
    ]);

    return { stage: consultation.stage, memberId: consultation.memberId ?? null };
  }

  /** 체험 예약 단계에서 체험 수업을 바꾼다 */
  @Transactional()
  async changeTrialSession({ id, trialSessionId }: { id: number; trialSessionId: number }) {
    const consultation = await this.getConsultation(id);

    if (consultation.stage !== ConsultationStage.TRIAL_SCHEDULED) {
      throw new ConsultationNotTrialScheduledException();
    }

    await this.assertTrialAvailable(trialSessionId, consultation.id);
    consultation.assignTrial(trialSessionId);

    await this.consultationRepository.save([consultation]);
  }

  private async assertTrialAvailable(sessionId: number, consultationId: number) {
    const session = await this.classSessionService.getSession(sessionId);

    if (session.currentStatus(NOW()) !== ClassSessionStatus.SCHEDULED) {
      throw new TrialSessionUnavailableException({ reason: 'not_scheduled' });
    }

    const booked = await this.consultationRepository.countTrialBooked(sessionId, consultationId);

    if (booked >= session.capacity) {
      throw new TrialSessionUnavailableException({ reason: 'full' });
    }
  }

  private async toCards(consultations: Consultation[]) {
    if (!consultations.length) {
      return [];
    }

    const now = dayjs(NOW());
    const staffName = await this.staffNames(
      consultations.map((consultation) => consultation.assigneeId).filter((staffId): staffId is number => !!staffId)
    );
    const sessionIds = [...new Set(consultations.map((c) => c.trialSessionId).filter((sid): sid is number => !!sid))];
    const sessions = new Map<number, { id: number; title: string; startedOn: string; instructorName: string }>();

    for (const sessionId of sessionIds) {
      const session = await this.classSessionService.retrieveForSummary(sessionId);
      if (session) sessions.set(sessionId, session);
    }

    return consultations.map((consultation) => ({
      id: consultation.id,
      name: consultation.name,
      phoneNumberMasked: maskPhone(consultation.phoneNumber),
      channel: consultation.channel,
      desiredClassType: consultation.desiredClassType,
      leadSource: consultation.leadSource,
      stage: consultation.stage,
      stageChangedOn: consultation.stageChangedOn,
      hoursInStage: Math.max(0, now.diff(dayjs(consultation.stageChangedOn), 'hour')),
      assignee: consultation.assigneeId
        ? { id: consultation.assigneeId, name: staffName.get(consultation.assigneeId) ?? '-' }
        : null,
      trialSession: consultation.trialSessionId ? (sessions.get(consultation.trialSessionId) ?? null) : null,
      dropReason: consultation.dropReason ?? null,
      memberId: consultation.memberId ?? null,
      createdAt: consultation.createdAt,
    }));
  }

  private async staffNames(ids: number[]) {
    const unique = [...new Set(ids)];
    const staffs = unique.length ? await this.staffRepository.find({ ids: unique }) : [];

    return new Map(staffs.map((staff) => [staff.id, staff.name]));
  }

  private async getStaff(id: number) {
    const [staff] = await this.staffRepository.find({ ids: [id] });

    if (!staff) {
      throw new StaffNotFoundException({ id });
    }

    return staff;
  }

  private async getConsultation(id: number) {
    const [consultation] = await this.consultationRepository.find({ ids: [id] });

    if (!consultation) {
      throw new ConsultationNotFoundException({ id });
    }

    return consultation;
  }
}

function maskPhone(phone: string) {
  const digits = (phone ?? '').replace(/\D/g, '');

  return digits.length < 8 ? phone : `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

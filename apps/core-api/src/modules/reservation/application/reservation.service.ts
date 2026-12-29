import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import { Transactional } from '@libs/decorators';
import { today } from '@libs/date';
import { Staff, StaffRole } from '@modules/staff/domain/staff.entity';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { ClassSessionService } from '@modules/class-session/application/class-session.service';
import { BookedCountReader } from '@modules/class-session/application/booked-count.reader';
import { ClassSession, ClassSessionStatus } from '@modules/class-session/domain/class-session.entity';
import { ClassSessionNotFoundException } from '@modules/class-session/domain/exception';
import { MemberRepository, MembershipRepository } from '@modules/member/infrastructure/member.repository';
import { MembershipHoldingRepository } from '@modules/member/infrastructure/membership-holding.repository';
import { Membership } from '@modules/member/domain/membership.entity';
import { MembershipHolding } from '@modules/member/domain/membership-holding.entity';
import { MemberNotFoundException, MembershipNotFoundException } from '@modules/member/domain/exception';
import { CenterSettingService } from '@modules/center-setting/application/center-setting.service';
import { Reservation, ReservationCancelReason, ReservationStatus } from '../domain/reservation.entity';
import { AttendanceCorrection } from '../domain/attendance-correction.entity';
import {
  AlreadyReservedException,
  MembershipNotUsableException,
  MembershipUnusableReason,
  ReservationNotFoundException,
  SessionFullException,
  SessionNotReservableException,
  UNUSABLE_MESSAGE,
} from '../domain/exception';
import { AttendanceCorrectionRepository, ReservationRepository } from '../infrastructure/reservation.repository';

const NOW = () => today('YYYY-MM-DD HH:mm:ss');

@Injectable()
export class ReservationService extends DddService {
  constructor(
    private readonly reservationRepository: ReservationRepository,
    private readonly correctionRepository: AttendanceCorrectionRepository,
    private readonly classSessionService: ClassSessionService,
    private readonly bookedCountReader: BookedCountReader,
    private readonly memberRepository: MemberRepository,
    private readonly membershipRepository: MembershipRepository,
    private readonly holdingRepository: MembershipHoldingRepository,
    private readonly centerSettingService: CenterSettingService,
    private readonly staffRepository: StaffRepository
  ) {
    super();
  }

  /**
   * 수업 일정의 예약 명단. 강사는 자기 수업만 (ClassSessionService.retrieve가 확인). 종료된 수업은 먼저 결석 정리.
   */
  async roster({ staff, sessionId }: { staff: Staff; sessionId: number }) {
    await this.reservationRepository.closeFinished(NOW(), sessionId);

    const session = await this.classSessionService.retrieve({ staff, id: sessionId });
    const reservations = await this.reservationRepository.find({ classSessionId: sessionId });
    const memberIds = [...new Set(reservations.map((r) => r.memberId))];
    const membershipIds = [...new Set(reservations.map((r) => r.membershipId))];
    const [members, memberships, corrections] = await Promise.all([
      memberIds.length ? this.memberRepository.find({ ids: memberIds }) : [],
      membershipIds.length ? this.membershipRepository.find({ ids: membershipIds }) : [],
      this.correctionRepository.findByReservations(reservations.map((r) => r.id)),
    ]);
    const memberOf = new Map(members.map((m) => [m.id, m]));
    const membershipOf = new Map(memberships.map((m) => [m.id, m]));
    const staffName = await this.staffNames([
      ...reservations.flatMap((r) => [r.reservedById, r.canceledById]),
      ...corrections.map((c) => c.correctedById),
    ]);

    return {
      session,
      reservations: reservations.map((r) => {
        const member = memberOf.get(r.memberId);
        const membership = membershipOf.get(r.membershipId);
        return {
          id: r.id,
          status: r.status,
          member: { id: r.memberId, name: member?.name ?? '-', phoneNumberMasked: member?.maskedPhoneNumber ?? null },
          membership: membership
            ? {
                id: membership.id,
                productName: membership.productName,
                remainingCount: membership.remainingCount,
                totalCount: membership.totalCount,
              }
            : null,
          checkedInOn: r.checkedInOn ?? null,
          reservedBy: r.reservedById ? { id: r.reservedById, name: staffName.get(r.reservedById) ?? '-' } : null,
          canceledOn: r.canceledOn ?? null,
          canceledBy: r.canceledById ? { id: r.canceledById, name: staffName.get(r.canceledById) ?? '-' } : null,
          cancelReason: r.cancelReason ?? null,
          countRestored: r.countRestored,
          createdAt: r.createdAt,
          corrections: corrections
            .filter((c) => c.reservationId === r.id)
            .map((c) => ({
              id: c.id,
              fromStatus: c.fromStatus,
              toStatus: c.toStatus,
              reason: c.reason ?? null,
              correctedBy: { id: c.correctedById, name: staffName.get(c.correctedById) ?? '-' },
              createdAt: c.createdAt,
            })),
        };
      }),
    };
  }

  /** 대리 예약 화면용 — 회원의 회원권별로 이 수업에 쓸 수 있는지 */
  async availableMemberships({ memberId, sessionId }: { memberId: number; sessionId: number }) {
    const session = await this.classSessionService.getSession(sessionId);
    const memberships = await this.membershipRepository.find({ memberIds: [memberId] });
    const holdings = await this.holdingRepository.find({ membershipIds: memberships.map((m) => m.id) });

    return {
      memberships: this.sortByExpiry(memberships).map((membership) => {
        const reason = this.unusableReason(membership, session, holdings, memberId);
        return {
          id: membership.id,
          productName: membership.productName,
          classType: membership.classType,
          remainingCount: membership.remainingCount,
          totalCount: membership.totalCount,
          expiredOn: membership.expiredOn,
          usable: !reason,
          unusableReason: reason ? UNUSABLE_MESSAGE[reason] : null,
        };
      }),
    };
  }

  /**
   * 대리 예약. 수업·회원권 행을 잠근 뒤 정원·회원권 조건을 확인하고 1회 차감한다.
   */
  @Transactional()
  async reserve({
    staff,
    sessionId,
    memberId,
    membershipId,
  }: {
    staff: Staff;
    sessionId: number;
    memberId: number;
    membershipId?: number;
  }) {
    const session = await this.reservationRepository.lockSession(sessionId);

    if (!session) {
      throw new ClassSessionNotFoundException({ id: sessionId });
    }

    if (session.currentStatus(NOW()) !== ClassSessionStatus.SCHEDULED) {
      throw new SessionNotReservableException();
    }

    const [member] = await this.memberRepository.find({ ids: [memberId] });

    if (!member) {
      throw new MemberNotFoundException({ id: memberId });
    }

    const duplicated = await this.reservationRepository.find({
      classSessionId: sessionId,
      memberId,
      statuses: [ReservationStatus.RESERVED, ReservationStatus.ATTENDED],
    });

    if (duplicated.length) {
      throw new AlreadyReservedException();
    }

    const booked = (await this.bookedCountReader.count([sessionId])).get(sessionId) ?? 0;

    if (booked >= session.capacity) {
      throw new SessionFullException();
    }

    const membership = await this.pickMembership({ session, memberId, membershipId });

    membership.deduct();
    await this.reservationRepository.saveMembership(membership);

    const reservation = Reservation.of({
      classSessionId: sessionId,
      memberId,
      membershipId: membership.id,
      reservedById: staff.id,
    });

    await this.reservationRepository.save([reservation]);

    return { id: reservation.id, membershipId: membership.id, remainingCount: membership.remainingCount };
  }

  /**
   * 예약 취소. 취소 마감 전이면 횟수를 돌려주고, 이후면 직원이 고른 대로(restoreCount).
   */
  @Transactional()
  async cancel({ staff, id, restoreCount }: { staff: Staff; id: number; restoreCount?: boolean }) {
    const reservation = await this.getReservation(id);

    await this.reservationRepository.closeFinished(NOW(), reservation.classSessionId);
    const [fresh] = await this.reservationRepository.find({ ids: [id] });
    const session = await this.classSessionService.getSession(fresh.classSessionId);
    const { cancelDeadlineHours } = await this.centerSettingService.get();
    const deadline = dayjs(session.startedOn).subtract(cancelDeadlineHours, 'hour').format('YYYY-MM-DD HH:mm:ss');
    const beforeDeadline = NOW() <= deadline;
    const restore = beforeDeadline || Boolean(restoreCount);

    fresh.cancel({ now: NOW(), staffId: staff.id, reason: ReservationCancelReason.STAFF, restoreCount: restore });

    if (restore) {
      const membership = await this.reservationRepository.lockMembership(fresh.membershipId);
      if (membership && !membership.isRefunded()) {
        membership.restore();
        await this.reservationRepository.saveMembership(membership);
      }
    }

    await this.reservationRepository.save([fresh]);

    return { countRestored: restore, beforeDeadline };
  }

  /** 출석 보정 — 강사는 자기 수업만. 보정 이력을 남긴다 */
  @Transactional()
  async correctAttendance({
    staff,
    id,
    status,
    reason,
  }: {
    staff: Staff;
    id: number;
    status: ReservationStatus.ATTENDED | ReservationStatus.ABSENT;
    reason?: string;
  }) {
    const reservation = await this.getReservation(id);

    if (staff.role === StaffRole.INSTRUCTOR) {
      await this.classSessionService.retrieve({ staff, id: reservation.classSessionId });
    }

    const from = reservation.correctAttendance(status);

    await this.reservationRepository.save([reservation]);
    await this.correctionRepository.save([
      AttendanceCorrection.of({
        reservationId: reservation.id,
        fromStatus: from,
        toStatus: status,
        correctedById: staff.id,
        reason,
      }),
    ]);

    return { status };
  }

  /** 종료된 수업의 예약됨을 결석으로 (주기 작업) */
  async closeFinished() {
    return this.reservationRepository.closeFinished(NOW());
  }

  private async pickMembership({
    session,
    memberId,
    membershipId,
  }: {
    session: ClassSession;
    memberId: number;
    membershipId?: number;
  }) {
    if (membershipId) {
      const membership = await this.reservationRepository.lockMembership(membershipId);

      if (!membership) {
        throw new MembershipNotFoundException({ id: membershipId });
      }

      const holdings = await this.holdingRepository.find({ membershipIds: [membership.id] });
      const reason = this.unusableReason(membership, session, holdings, memberId);

      if (reason) {
        throw new MembershipNotUsableException({ reason });
      }

      return membership;
    }

    const memberships = await this.membershipRepository.find({ memberIds: [memberId] });
    const holdings = await this.holdingRepository.find({ membershipIds: memberships.map((m) => m.id) });
    const sorted = this.sortByExpiry(memberships);
    const candidate = sorted.find((m) => !this.unusableReason(m, session, holdings, memberId));

    if (!candidate) {
      // NOTE: 회원권이 하나뿐이면 그 이유를 그대로 알려 준다 (예: 홀딩 중). 여러 개면 '쓸 수 있는 회원권 없음'
      const reason = sorted.length === 1 ? this.unusableReason(sorted[0], session, holdings, memberId) : null;
      throw new MembershipNotUsableException({ reason: reason ?? 'none' });
    }

    // NOTE: 고른 뒤 잠가서 다시 확인한다 (동시 차감 대비)
    const locked = await this.reservationRepository.lockMembership(candidate.id);
    const reason = locked ? this.unusableReason(locked, session, holdings, memberId) : 'none';

    if (!locked || reason) {
      throw new MembershipNotUsableException({ reason: reason || 'none' });
    }

    return locked;
  }

  private unusableReason(
    membership: Membership,
    session: ClassSession,
    holdings: MembershipHolding[],
    memberId: number
  ): MembershipUnusableReason | null {
    const date = session.startedOn.slice(0, 10);

    if (membership.memberId !== memberId) return 'other_member';
    if (membership.isRefunded()) return 'refunded';
    if (membership.classType !== session.classType) return 'class_type';
    if (date < membership.startedOn || date > membership.expiredOn) return 'period';
    if (membership.remainingCount <= 0) return 'exhausted';
    if (holdings.some((h) => h.membershipId === membership.id && h.covers(date))) return 'holding';

    return null;
  }

  private sortByExpiry(memberships: Membership[]) {
    return [...memberships].sort((a, b) => a.expiredOn.localeCompare(b.expiredOn) || a.id - b.id);
  }

  private async staffNames(ids: (number | null | undefined)[]) {
    const unique = [...new Set(ids.filter((id): id is number => !!id))];
    const staffs = unique.length ? await this.staffRepository.find({ ids: unique }) : [];
    return new Map(staffs.map((s) => [s.id, s.name]));
  }

  private async getReservation(id: number) {
    const [reservation] = await this.reservationRepository.find({ ids: [id] });

    if (!reservation) {
      throw new ReservationNotFoundException({ id });
    }

    return reservation;
  }
}

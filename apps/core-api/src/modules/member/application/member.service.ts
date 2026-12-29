import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import { today } from '@libs/date';
import { Transactional } from '@libs/decorators';
import type { CalendarDate } from '@libs/types';
import { PaginationOptions } from '@libs/utils';
import { Staff } from '@modules/staff/domain/staff.entity';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { MembershipProductService } from '@modules/membership-product/application/membership-product.service';
import { MembershipProductNotOnSaleException } from '@modules/membership-product/domain/exception';
import { Member } from '../domain/member.entity';
import { Membership, MembershipStatus } from '../domain/membership.entity';
import { MembershipAdjustment } from '../domain/membership-adjustment.entity';
import {
  HoldingHasReservationsException,
  HoldingInvalidException,
  HoldingNotFoundException,
  HoldingNotReleasableException,
  HoldingOverlapException,
  MemberNotFoundException,
  MembershipNotFoundException,
} from '../domain/exception';
import {
  MemberRepository,
  MembershipAdjustmentRepository,
  MembershipRepository,
} from '../infrastructure/member.repository';
import { MembershipHoldingRepository } from '../infrastructure/membership-holding.repository';
import { HOLDING_MAX_DAYS, MembershipHolding, MembershipHoldingStatus } from '../domain/membership-holding.entity';

export interface EnrollArgs {
  staff: Staff;
  customerId?: number | null;
  name: string;
  phoneNumber: string;
  sourceConsultationId: number;
  productId: number;
  startedOn: string;
  paidAmount: number;
}

@Injectable()
export class MemberService extends DddService {
  constructor(
    private readonly memberRepository: MemberRepository,
    private readonly membershipRepository: MembershipRepository,
    private readonly membershipAdjustmentRepository: MembershipAdjustmentRepository,
    private readonly membershipProductService: MembershipProductService,
    private readonly holdingRepository: MembershipHoldingRepository,
    private readonly staffRepository: StaffRepository
  ) {
    super();
  }

  /**
   * 상담 등록 완료 처리 — 회원(고객 계정이 이미 회원이면 재사용)과 회원권을 만든다.
   * 상담 단계 변경과 같은 트랜잭션 안에서 호출된다.
   */
  async enroll(args: EnrollArgs) {
    const product = await this.membershipProductService.getProduct(args.productId);

    if (!product.isOnSale()) {
      throw new MembershipProductNotOnSaleException({ id: product.id });
    }

    let member = args.customerId ? (await this.memberRepository.find({ customerId: args.customerId }))[0] : undefined;

    if (!member) {
      member = Member.of({
        customerId: args.customerId ?? null,
        name: args.name,
        phoneNumber: args.phoneNumber,
        sourceConsultationId: args.sourceConsultationId,
        registeredOn: today(),
      });
      await this.memberRepository.save([member]);
    }

    const membership = Membership.of({
      memberId: member.id,
      product,
      startedOn: args.startedOn as CalendarDate,
      // NOTE: 유효기간 N일 = 시작일 포함 N일째 되는 날까지 사용 가능
      expiredOn: dayjs(args.startedOn)
        .add(product.validDays - 1, 'day')
        .format('YYYY-MM-DD') as CalendarDate,
      paidAmount: args.paidAmount,
      issuedById: args.staff.id,
    });

    await this.membershipRepository.save([membership]);

    return { member, membership };
  }

  async search({ keyword, status }: { keyword?: string; status?: MembershipStatus }, options?: PaginationOptions) {
    const now = today();
    const [members, total] = await this.memberRepository.search({ keyword, status, today: now }, options);
    const memberships = await this.membershipRepository.find({ memberIds: members.map((member) => member.id) });
    const holdingIds = await this.holdingMembershipIds(memberships, now);
    const currentOf = new Map<number, Membership>();

    for (const membership of memberships) {
      if (!currentOf.has(membership.memberId)) {
        currentOf.set(membership.memberId, membership);
      }
    }

    return {
      members: members.map((member) => ({
        id: member.id,
        name: member.name,
        phoneNumberMasked: member.maskedPhoneNumber,
        registeredOn: member.registeredOn,
        currentMembership: this.toMembershipSummary(currentOf.get(member.id), now, holdingIds),
      })),
      total,
    };
  }

  async retrieve({ id }: { id: number }) {
    const member = await this.getMember(id);
    const now = today();
    const memberships = await this.membershipRepository.find({ memberIds: [member.id] });
    const adjustments = await this.membershipAdjustmentRepository.find({
      membershipIds: memberships.map((membership) => membership.id),
    });
    const holdings = await this.holdingRepository.find({
      membershipIds: memberships.map((membership) => membership.id),
    });
    const holdingIds = new Set(
      holdings.filter((holding) => holding.covers(now)).map((holding) => holding.membershipId)
    );
    const [upcomingReservations, payments] = await Promise.all([
      this.memberRepository.findUpcomingReservations(member.id, today('YYYY-MM-DD HH:mm:ss')),
      this.memberRepository.findPaymentIds(memberships.map((membership) => membership.id)),
    ]);
    const staffIds = [
      ...new Set([
        ...adjustments.map((adjustment) => adjustment.adjustedById),
        ...holdings.map((holding) => holding.createdById),
        ...memberships.map((membership) => membership.issuedById).filter((staffId): staffId is number => !!staffId),
      ]),
    ];
    const staffs = staffIds.length ? await this.staffRepository.find({ ids: staffIds }) : [];
    const staffName = new Map(staffs.map((staff) => [staff.id, staff.name]));

    return {
      id: member.id,
      name: member.name,
      phoneNumber: member.phoneNumber,
      phoneNumberMasked: member.maskedPhoneNumber,
      memo: member.memo ?? null,
      registeredOn: member.registeredOn,
      customerId: member.customerId ?? null,
      sourceConsultationId: member.sourceConsultationId ?? null,
      upcomingReservations,
      memberships: memberships.map((membership) => ({
        ...this.toMembershipSummary(membership, now, holdingIds),
        paymentId: payments.get(membership.id) ?? null,
        refundedOn: membership.refundedOn ?? null,
        holdings: holdings
          .filter((holding) => holding.membershipId === membership.id)
          .map((holding) => ({
            id: holding.id,
            startedOn: holding.startedOn,
            endedOn: holding.endedOn,
            days: holding.days,
            status: holding.currentStatus(now),
            reason: holding.reason ?? null,
            createdBy: { id: holding.createdById, name: staffName.get(holding.createdById) ?? '-' },
            releasedOn: holding.releasedOn ?? null,
            createdAt: holding.createdAt,
          })),
        paidAmount: membership.paidAmount,
        paymentMethod: membership.paymentMethod,
        issuedBy: membership.issuedById
          ? { id: membership.issuedById, name: staffName.get(membership.issuedById) ?? '-' }
          : null,
        createdAt: membership.createdAt,
        adjustments: adjustments
          .filter((adjustment) => adjustment.membershipId === membership.id)
          .map((adjustment) => ({
            id: adjustment.id,
            delta: adjustment.delta,
            beforeCount: adjustment.beforeCount,
            afterCount: adjustment.afterCount,
            reason: adjustment.reason,
            adjustedBy: { id: adjustment.adjustedById, name: staffName.get(adjustment.adjustedById) ?? '-' },
            createdAt: adjustment.createdAt,
          })),
      })),
    };
  }

  async changeMemo({ id, memo }: { id: number; memo?: string | null }) {
    const member = await this.getMember(id);

    member.changeMemo(memo ?? null);

    await this.memberRepository.save([member]);
  }

  /**
   * 잔여 횟수 조정 — 조정과 이력을 한 트랜잭션으로 저장한다.
   */
  @Transactional()
  async adjustMembership({ staff, id, delta, reason }: { staff: Staff; id: number; delta: number; reason: string }) {
    const [membership] = await this.membershipRepository.find({ ids: [id] });

    if (!membership) {
      throw new MembershipNotFoundException({ id });
    }

    const { before, after } = membership.adjust({ delta, reason });
    const adjustment = MembershipAdjustment.of({
      membershipId: membership.id,
      delta,
      beforeCount: before,
      afterCount: after,
      reason: reason.trim(),
      adjustedById: staff.id,
    });

    await this.membershipRepository.save([membership]);
    await this.membershipAdjustmentRepository.save([adjustment]);

    return { remainingCount: after, status: membership.currentStatus(today()) };
  }

  /**
   * 회원권 홀딩 — 한 번에 1~30일, 오늘 이후 시작, 겹치는 홀딩·기간 안의 예약이 있으면 거부. 만료일을 일수만큼 늦춘다.
   */
  @Transactional()
  async holdMembership({
    staff,
    id,
    startedOn,
    days,
    reason,
  }: {
    staff: Staff;
    id: number;
    startedOn: string;
    days: number;
    reason?: string;
  }) {
    const [membership] = await this.membershipRepository.find({ ids: [id] });

    if (!membership) {
      throw new MembershipNotFoundException({ id });
    }

    const now = today();
    const status = membership.currentStatus(now);

    if (status === MembershipStatus.REFUNDED || status === MembershipStatus.EXPIRED) {
      throw new HoldingInvalidException({ message: '환불·만료된 회원권은 홀딩할 수 없습니다.' });
    }

    if (!Number.isInteger(days) || days < 1 || days > HOLDING_MAX_DAYS) {
      throw new HoldingInvalidException({ message: `홀딩은 한 번에 1~${HOLDING_MAX_DAYS}일까지 할 수 있습니다.` });
    }

    if (startedOn < now) {
      throw new HoldingInvalidException({ message: '홀딩 시작일은 오늘 이후여야 합니다.' });
    }

    const holding = MembershipHolding.of({ membershipId: id, startedOn, days, reason, createdById: staff.id });
    const existing = await this.holdingRepository.find({ membershipIds: [id] });

    if (existing.some((other) => other.overlaps(holding.startedOn, holding.endedOn))) {
      throw new HoldingOverlapException();
    }

    const reserved = await this.holdingRepository.countReservedInPeriod(id, holding.startedOn, holding.endedOn);

    if (reserved > 0) {
      throw new HoldingHasReservationsException({ count: reserved });
    }

    membership.shiftExpiry(days);

    await this.holdingRepository.save([holding]);
    await this.membershipRepository.save([membership]);

    return { id: holding.id, expiredOn: membership.expiredOn };
  }

  /** 홀딩 조기 해제 — 쓰지 않은 일수만큼 만료일을 앞당긴다 */
  @Transactional()
  async releaseHolding({ staff, holdingId }: { staff: Staff; holdingId: number }) {
    const [holding] = await this.holdingRepository.find({ ids: [holdingId] });

    if (!holding) {
      throw new HoldingNotFoundException({ id: holdingId });
    }

    const now = today();

    if (holding.currentStatus(now) !== MembershipHoldingStatus.HOLDING) {
      throw new HoldingNotReleasableException();
    }

    const [membership] = await this.membershipRepository.find({ ids: [holding.membershipId] });
    const unusedDays = holding.release({ today: now, staffId: staff.id });

    membership.shiftExpiry(-unusedDays);

    await this.holdingRepository.save([holding]);
    await this.membershipRepository.save([membership]);

    return { expiredOn: membership.expiredOn, returnedDays: unusedDays };
  }

  /** 오늘 홀딩 중인 회원권 id */
  private async holdingMembershipIds(memberships: Membership[], now: CalendarDate) {
    const holdings = await this.holdingRepository.find({
      membershipIds: memberships.map((membership) => membership.id),
    });

    return new Set(holdings.filter((holding) => holding.covers(now)).map((holding) => holding.membershipId));
  }

  private toMembershipSummary(
    membership: Membership | undefined,
    now: CalendarDate,
    holdingIds: Set<number> = new Set()
  ) {
    if (!membership) {
      return null;
    }

    return {
      id: membership.id,
      productName: membership.productName,
      classType: membership.classType,
      totalCount: membership.totalCount,
      remainingCount: membership.remainingCount,
      startedOn: membership.startedOn,
      expiredOn: membership.expiredOn,
      status: membership.currentStatus(now, holdingIds.has(membership.id)),
    };
  }

  private async getMember(id: number) {
    const [member] = await this.memberRepository.find({ ids: [id] });

    if (!member) {
      throw new MemberNotFoundException({ id });
    }

    return member;
  }
}

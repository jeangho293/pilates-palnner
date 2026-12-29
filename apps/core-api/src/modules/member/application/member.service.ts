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
import { MemberNotFoundException, MembershipNotFoundException } from '../domain/exception';
import {
  MemberRepository,
  MembershipAdjustmentRepository,
  MembershipRepository,
} from '../infrastructure/member.repository';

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
        currentMembership: this.toMembershipSummary(currentOf.get(member.id), now),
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
    const staffIds = [
      ...new Set([
        ...adjustments.map((adjustment) => adjustment.adjustedById),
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
      memberships: memberships.map((membership) => ({
        ...this.toMembershipSummary(membership, now),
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

  private toMembershipSummary(membership: Membership | undefined, now: CalendarDate) {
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
      status: membership.currentStatus(now),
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

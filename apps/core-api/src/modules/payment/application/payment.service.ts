import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { Transactional } from '@libs/decorators';
import { today } from '@libs/date';
import { PaginationOptions } from '@libs/utils';
import { Staff } from '@modules/staff/domain/staff.entity';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { MemberRepository, MembershipRepository } from '@modules/member/infrastructure/member.repository';
import { Membership } from '@modules/member/domain/membership.entity';
import { MembershipProductService } from '@modules/membership-product/application/membership-product.service';
import { Payment, PaymentMethod, PaymentStatus } from '../domain/payment.entity';
import { PaymentGatewayException, PaymentNotFoundException } from '../domain/exception';
import { PaymentRepository } from '../infrastructure/payment.repository';
import { PaymentGateway } from '../infrastructure/payment-gateway';

const NOW = () => today('YYYY-MM-DD HH:mm:ss');

@Injectable()
export class PaymentService extends DddService {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly paymentGateway: PaymentGateway,
    private readonly memberRepository: MemberRepository,
    private readonly membershipRepository: MembershipRepository,
    private readonly membershipProductService: MembershipProductService,
    private readonly staffRepository: StaffRepository
  ) {
    super();
  }

  /** 데스크 등록(상담 등록 완료)의 현장 결제를 결제 내역에 남긴다 — 등록과 같은 트랜잭션에서 호출 */
  async recordOnsite({ staff, membership }: { staff: Staff; membership: Membership }) {
    const payment = Payment.onsite({
      memberId: membership.memberId,
      productId: membership.productId,
      membershipId: membership.id,
      amount: membership.paidAmount,
      staffId: staff.id,
      now: NOW(),
    });

    await this.paymentRepository.save([payment]);

    return payment;
  }

  async search(
    conditions: { keyword?: string; status?: PaymentStatus; method?: PaymentMethod },
    options?: PaginationOptions
  ) {
    const [payments, total] = await this.paymentRepository.search(conditions, options);
    const names = await this.memberNames(payments.map((payment) => payment.memberId));
    const products = await this.productNames(payments.map((payment) => payment.productId));

    return {
      payments: payments.map((payment) => ({
        id: payment.id,
        orderId: payment.orderId,
        member: { id: payment.memberId, name: names.get(payment.memberId) ?? '-' },
        productName: products.get(payment.productId) ?? '-',
        method: payment.method,
        status: payment.status,
        amount: payment.amount,
        refundedAmount: payment.refundedAmount ?? null,
        paidOn: payment.paidOn ?? null,
        createdAt: payment.createdAt,
      })),
      total,
    };
  }

  async retrieve({ id }: { id: number }) {
    const payment = await this.getPayment(id);
    const [membership] = payment.membershipId
      ? await this.membershipRepository.find({ ids: [payment.membershipId] })
      : [];
    const names = await this.memberNames([payment.memberId]);
    const products = await this.productNames([payment.productId]);
    const staffIds = [payment.refundedById, payment.recordedById].filter((sid): sid is number => !!sid);
    const staffs = staffIds.length ? await this.staffRepository.find({ ids: staffIds }) : [];
    const staffName = new Map(staffs.map((staff) => [staff.id, staff.name]));
    const now = today();

    return {
      id: payment.id,
      orderId: payment.orderId,
      member: { id: payment.memberId, name: names.get(payment.memberId) ?? '-' },
      productName: products.get(payment.productId) ?? '-',
      method: payment.method,
      status: payment.status,
      amount: payment.amount,
      paymentKeyMasked: payment.paymentKey
        ? `${payment.paymentKey.slice(0, 5)}••••${payment.paymentKey.slice(-4)}`
        : null,
      paidOn: payment.paidOn ?? null,
      failureReason: payment.failureReason ?? null,
      recordedBy: payment.recordedById
        ? { id: payment.recordedById, name: staffName.get(payment.recordedById) ?? '-' }
        : null,
      refund: payment.refundedOn
        ? {
            amount: payment.refundedAmount,
            refundedOn: payment.refundedOn,
            reason: payment.refundReason,
            refundedBy: payment.refundedById
              ? { id: payment.refundedById, name: staffName.get(payment.refundedById) ?? '-' }
              : null,
          }
        : null,
      membership: membership
        ? {
            id: membership.id,
            productName: membership.productName,
            remainingCount: membership.remainingCount,
            totalCount: membership.totalCount,
            expiredOn: membership.expiredOn,
            status: membership.currentStatus(now),
          }
        : null,
      /** 지금 환불하면 돌려줄 금액 (완료 상태일 때만) */
      refundPreview:
        payment.status === PaymentStatus.PAID
          ? {
              amount: membership
                ? Payment.refundAmountOf(payment.amount, membership.remainingCount, membership.totalCount)
                : payment.amount,
              remainingCount: membership?.remainingCount ?? null,
              totalCount: membership?.totalCount ?? null,
            }
          : null,
      createdAt: payment.createdAt,
    };
  }

  /**
   * 테스트 환불 — 결제 행을 잠가 두 번 환불을 막고, 결제·회원권·남은 예약을 한 트랜잭션으로 정리한다.
   */
  @Transactional()
  async refund({ staff, id, reason }: { staff: Staff; id: number; reason: string }) {
    const payment = await this.paymentRepository.lock(id);

    if (!payment) {
      throw new PaymentNotFoundException({ id });
    }

    const membership = payment.membershipId
      ? await this.membershipRepository.find({ ids: [payment.membershipId] }).then(([m]) => m)
      : undefined;
    const amount = membership
      ? Payment.refundAmountOf(payment.amount, membership.remainingCount, membership.totalCount)
      : payment.amount;
    const now = NOW();

    payment.refund({ amount, now, staffId: staff.id, reason });

    if (payment.method === PaymentMethod.TOSS && payment.paymentKey) {
      try {
        await this.paymentGateway.cancel({ paymentKey: payment.paymentKey, amount, reason });
      } catch (error) {
        throw new PaymentGatewayException({ message: (error as Error).message });
      }
    }

    await this.paymentRepository.save([payment]);

    let canceledReservations = 0;

    if (membership) {
      membership.refund(now);
      await this.membershipRepository.save([membership]);
      canceledReservations = await this.paymentRepository.cancelReservationsOfMembership(membership.id, now, staff.id);
    }

    return { refundedAmount: amount, canceledReservations };
  }

  private async memberNames(ids: number[]) {
    const unique = [...new Set(ids)];
    const members = unique.length ? await this.memberRepository.find({ ids: unique }) : [];
    return new Map(members.map((member) => [member.id, member.name]));
  }

  private async productNames(ids: number[]) {
    const map = new Map<number, string>();
    for (const productId of new Set(ids)) {
      try {
        map.set(productId, (await this.membershipProductService.getProduct(productId)).name);
      } catch {
        map.set(productId, '-');
      }
    }
    return map;
  }

  private async getPayment(id: number) {
    const [payment] = await this.paymentRepository.find({ ids: [id] });

    if (!payment) {
      throw new PaymentNotFoundException({ id });
    }

    return payment;
  }
}

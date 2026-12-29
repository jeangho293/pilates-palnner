import { DddRepository } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import { In } from 'typeorm';
import { checkInValue, stripUndefined } from '@libs/utils';
import { ClassSession } from '@modules/class-session/domain/class-session.entity';
import { Membership } from '@modules/member/domain/membership.entity';
import { Reservation, ReservationStatus, SEAT_TAKING_STATUSES } from '../domain/reservation.entity';
import { AttendanceCorrection } from '../domain/attendance-correction.entity';

@Injectable()
export class ReservationRepository extends DddRepository<Reservation> {
  entityClass = Reservation;

  async find(conditions: {
    ids?: number[];
    classSessionId?: number;
    memberId?: number;
    membershipId?: number;
    statuses?: ReservationStatus[];
  }) {
    return this.entityManager.find(this.entityClass, {
      where: stripUndefined({
        id: checkInValue(conditions.ids),
        classSessionId: conditions.classSessionId,
        memberId: conditions.memberId,
        membershipId: conditions.membershipId,
        status: checkInValue(conditions.statuses),
      }),
      order: { id: 'ASC' },
    });
  }

  async countSeatTaking(classSessionId: number) {
    return this.entityManager.count(this.entityClass, { where: { classSessionId, status: In(SEAT_TAKING_STATUSES) } });
  }

  /** 트랜잭션 안에서 수업 일정 행을 잠근다 (동시 예약 시 정원 정합) */
  async lockSession(id: number) {
    return this.entityManager.findOne(ClassSession, { where: { id }, lock: { mode: 'pessimistic_write' } });
  }

  /** 트랜잭션 안에서 회원권 행을 잠근다 (횟수 정합) */
  async lockMembership(id: number) {
    return this.entityManager.findOne(Membership, { where: { id }, lock: { mode: 'pessimistic_write' } });
  }

  async saveMembership(membership: Membership) {
    await this.entityManager.save(Membership, membership);
  }

  /**
   * 종료 시각이 지난 수업의 '예약됨'을 결석으로 정리한다 (횟수는 돌려주지 않는다).
   */
  async closeFinished(now: string, classSessionId?: number) {
    const query = this.entityManager
      .createQueryBuilder()
      .update(Reservation)
      .set({ status: ReservationStatus.ABSENT, updatedBy: 'auto-absent' })
      .where('status = :reserved', { reserved: ReservationStatus.RESERVED })
      .andWhere('classSessionId IN (SELECT s.id FROM class_session s WHERE s.endedOn <= :now)', { now });

    if (classSessionId) {
      query.andWhere('classSessionId = :classSessionId', { classSessionId });
    }

    const result = await query.execute();

    return result.affected ?? 0;
  }
}

@Injectable()
export class AttendanceCorrectionRepository extends DddRepository<AttendanceCorrection> {
  entityClass = AttendanceCorrection;

  async findByReservations(reservationIds: number[]) {
    if (!reservationIds.length) {
      return [];
    }

    return this.entityManager.find(this.entityClass, {
      where: { reservationId: In(reservationIds) },
      order: { id: 'DESC' },
    });
  }
}

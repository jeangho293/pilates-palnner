import { DddException, DddService } from '@libs/ddd';
import { HttpStatus, Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import { startOfThisWeek, today } from '@libs/date';
import type { ClassType } from '@libs/enums';
import { InstructorRepository } from '@modules/instructor/infrastructure/instructor.entity';
import { InstructorNotFoundException } from '@modules/instructor/domain/exception';
import { ClassSessionRepository } from '@modules/class-session/infrastructure/class-session.repository';
import { BookedCountReader } from '@modules/class-session/application/booked-count.reader';
import { ClassSession } from '@modules/class-session/domain/class-session.entity';
import { MembershipProductRepository } from '@modules/membership-product/infrastructure/membership-product.repository';
import { MembershipProductStatus } from '@modules/membership-product/domain/membership-product.entity';

class PublicRangeException extends DddException {
  constructor() {
    const message = '조회 기간이 올바르지 않습니다. (최대 14일)';
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      errorCode: 'PUBLIC_INVALID_RANGE',
      clientMessage: message,
      serverMessage: message,
    });
  }
}

/** 공개 시간표 한 번에 볼 수 있는 기간 (주간 화면 + 여유) */
const MAX_PUBLIC_RANGE_DAYS = 14;

/**
 * 고객 웹 공개 정보 — 로그인 없이 보는 회원권 상품·강사·시간표.
 * 직원 전용 정보(정원 외 배정 내역, 담당자 등)는 내보내지 않는다.
 */
@Injectable()
export class PublicSiteService extends DddService {
  constructor(
    private readonly instructorRepository: InstructorRepository,
    private readonly classSessionRepository: ClassSessionRepository,
    private readonly bookedCountReader: BookedCountReader,
    private readonly membershipProductRepository: MembershipProductRepository
  ) {
    super();
  }

  /** 판매 중인 회원권 상품 (수업 종류 → 가격순) */
  async membershipProducts() {
    const [products] = await this.membershipProductRepository.findAndCount(
      { status: MembershipProductStatus.ON_SALE },
      { limit: 100 }
    );

    return {
      products: products
        .sort((a, b) => a.classType.localeCompare(b.classType) || a.price - b.price)
        .map((p) => ({
          id: p.id,
          name: p.name,
          classType: p.classType,
          totalCount: p.totalCount,
          validDays: p.validDays,
          price: p.price,
        })),
    };
  }

  async instructors() {
    const instructors = await this.instructorRepository.findPublic();

    return {
      instructors: instructors.map((i) => ({
        id: i.id,
        name: i.name,
        profileImageUrl: i.profileImageUrl ?? null,
        specialties: i.specialties.filter(Boolean),
        career: i.career,
      })),
    };
  }

  /** 강사 상세 + 이번 주(월~일) 담당 수업. 비공개·퇴사 강사는 404 */
  async instructor(id: number) {
    const [instructor] = await this.instructorRepository.findPublic({ ids: [id] });

    if (!instructor) {
      throw new InstructorNotFoundException({ id });
    }

    const from = dayjs(startOfThisWeek());
    const sessions = await this.classSessionRepository.findInRange({
      from: from.format('YYYY-MM-DD 00:00:00'),
      to: from.add(7, 'day').format('YYYY-MM-DD 00:00:00'),
      instructorId: id,
    });

    return {
      id: instructor.id,
      name: instructor.name,
      profileImageUrl: instructor.profileImageUrl ?? null,
      specialties: instructor.specialties.filter(Boolean),
      career: instructor.career,
      introduction: instructor.introduction,
      sessions: await this.toSessions(sessions, new Map([[instructor.id, instructor.name]])),
    };
  }

  /** 공개 시간표 — 남은 자리 = 정원 − (체험 배정 + 예약) */
  async classSessions({
    from,
    to,
    classType,
    instructorId,
  }: {
    from: string;
    to: string;
    classType?: ClassType;
    instructorId?: number;
  }) {
    const start = dayjs(from);
    const end = dayjs(to).add(1, 'day');

    if (!end.isAfter(start) || end.diff(start, 'day') > MAX_PUBLIC_RANGE_DAYS) {
      throw new PublicRangeException();
    }

    const sessions = await this.classSessionRepository.findInRange({
      from: start.format('YYYY-MM-DD 00:00:00'),
      to: end.format('YYYY-MM-DD 00:00:00'),
      classType,
      instructorId,
    });
    const instructorIds = [...new Set(sessions.map((s) => s.instructorId))];
    const instructors = instructorIds.length ? await this.instructorRepository.find({ ids: instructorIds }) : [];

    return { sessions: await this.toSessions(sessions, new Map(instructors.map((i) => [i.id, i.name]))) };
  }

  private async toSessions(sessions: ClassSession[], names: Map<number, string>) {
    if (!sessions.length) return [];

    const now = today('YYYY-MM-DD HH:mm:ss');
    const booked = await this.bookedCountReader.count(sessions.map((s) => s.id));

    return sessions.map((s) => ({
      id: s.id,
      classType: s.classType,
      title: s.title,
      startedOn: s.startedOn,
      endedOn: s.endedOn,
      capacity: s.capacity,
      remainingSeats: Math.max(0, s.capacity - (booked.get(s.id) ?? 0)),
      status: s.currentStatus(now),
      instructor: { id: s.instructorId, name: names.get(s.instructorId) ?? '-' },
    }));
  }
}

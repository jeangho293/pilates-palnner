import { DddService } from '@libs/ddd';
import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import { randomUUID } from 'node:crypto';
import { Transactional } from '@libs/decorators';
import { today } from '@libs/date';
import { ClassType } from '@libs/enums';
import type { CalendarDate } from '@libs/types';
import { Staff, StaffRole, StaffStatus } from '@modules/staff/domain/staff.entity';
import { StaffRepository } from '@modules/staff/infrastructure/staff.repository';
import { InstructorRepository } from '@modules/instructor/infrastructure/instructor.entity';
import { InstructorNotFoundException } from '@modules/instructor/domain/exception';
import { ForbiddenException } from '@libs/guards';
import { ClassSession } from '../domain/class-session.entity';
import {
  ClassSessionInvalidRangeException,
  ClassSessionInvalidTimeException,
  ClassSessionNoDatesException,
  ClassSessionNotFoundException,
  ClassSessionOverlapException,
  InstructorNotAssignableException,
} from '../domain/exception';
import { ClassSessionRepository } from '../infrastructure/class-session.repository';
import { ClassSessionCreateDto, ClassSessionQueryDto, ClassSessionResponse } from '../presentation/dto';
import { BookedCountReader } from './booked-count.reader';
import { SessionReservationCleaner } from './session-reservation-cleaner';

const WEEKDAY_LABEL = ['일', '월', '화', '수', '목', '금', '토'];
const MAX_RANGE_DAYS = 62;

@Injectable()
export class ClassSessionService extends DddService {
  constructor(
    private readonly classSessionRepository: ClassSessionRepository,
    private readonly instructorRepository: InstructorRepository,
    private readonly staffRepository: StaffRepository,
    private readonly bookedCountReader: BookedCountReader,
    private readonly sessionReservationCleaner: SessionReservationCleaner
  ) {
    super();
  }

  /**
   * 수업 일정을 만든다. 반복이면 기준 날짜의 주부터 weeks주 동안 고른 요일마다 만든다(기준 날짜 이전은 제외).
   * 하나라도 같은 강사의 예정 수업과 겹치면 아무것도 만들지 않는다.
   */
  @Transactional()
  async create({ staff, ...dto }: { staff: Staff } & ClassSessionCreateDto) {
    if (dto.endTime <= dto.startTime) {
      throw new ClassSessionInvalidTimeException();
    }

    const instructor = await this.getAssignableInstructor(dto.instructorId);
    const dates = dto.repeat ? this.repeatDates(dto.date, dto.repeat.weekdays, dto.repeat.weeks) : [dto.date];

    if (!dates.length) {
      throw new ClassSessionNoDatesException();
    }

    const recurrenceGroupId = dto.repeat ? randomUUID() : null;
    const sessions = dates.map((date) =>
      ClassSession.of({
        classType: dto.classType,
        title: dto.title.trim(),
        instructorId: instructor.id,
        startedOn: `${date} ${dto.startTime}:00` as CalendarDate,
        endedOn: `${date} ${dto.endTime}:00` as CalendarDate,
        capacity: dto.classType === ClassType.PRIVATE ? 1 : dto.capacity,
        recurrenceGroupId,
        createdById: staff.id,
      })
    );

    for (const session of sessions) {
      await this.assertNoOverlap(session, instructor.name);
    }

    await this.classSessionRepository.save(sessions);

    return { count: sessions.length, recurrenceGroupId, sessionIds: sessions.map((session) => session.id) };
  }

  /**
   * 기간 조회. 강사는 자기 수업만 본다 (instructorId 조건은 무시).
   */
  async list({ staff, from, to, instructorId, classType }: { staff: Staff } & ClassSessionQueryDto) {
    const start = dayjs(from);
    const end = dayjs(to).add(1, 'day');

    if (!end.isAfter(start) || end.diff(start, 'day') > MAX_RANGE_DAYS) {
      throw new ClassSessionInvalidRangeException();
    }

    let targetInstructorId = instructorId;

    if (staff.role === StaffRole.INSTRUCTOR) {
      const [mine] = await this.instructorRepository.find({ staffId: staff.id });

      if (!mine) {
        return { sessions: [] };
      }

      targetInstructorId = mine.id;
    }

    const sessions = await this.classSessionRepository.findInRange({
      from: `${start.format('YYYY-MM-DD')} 00:00:00`,
      to: `${end.format('YYYY-MM-DD')} 00:00:00`,
      instructorId: targetInstructorId,
      classType,
    });

    return { sessions: await this.toResponses(sessions) };
  }

  async retrieve({ staff, id }: { staff: Staff; id: number }) {
    const session = await this.getSession(id);

    await this.assertCanView(staff, session);

    const [response] = await this.toResponses([session]);

    return response;
  }

  @Transactional()
  async changeInstructor({ id, instructorId }: { id: number; instructorId: number }) {
    const session = await this.getSession(id);
    const instructor = await this.getAssignableInstructor(instructorId);

    session.changeInstructor(instructor.id);
    await this.assertNoOverlap(session, instructor.name);

    await this.classSessionRepository.save([session]);
  }

  /**
   * 수업 취소 — 예약됨 예약을 모두 취소하고 회원권 횟수를 돌려준다 (한 트랜잭션).
   */
  @Transactional()
  async cancel({ staff, id, reason }: { staff: Staff; id: number; reason: string }) {
    const session = await this.getSession(id);
    const now = today('YYYY-MM-DD HH:mm:ss');

    session.cancel({ reason: reason.trim(), now });

    await this.classSessionRepository.save([session]);
    const canceledReservations = await this.sessionReservationCleaner.cancelAll({
      sessionId: id,
      staffId: staff.id,
      now,
    });

    return { canceledReservations };
  }

  /** 다른 화면(상담 카드 등)에 보여 줄 수업 요약. 없으면 null */
  async retrieveForSummary(id: number) {
    const [session] = await this.classSessionRepository.find({ ids: [id] });

    if (!session) {
      return null;
    }

    const [instructor] = await this.instructorRepository.find({ ids: [session.instructorId] });

    return {
      id: session.id,
      title: session.title,
      classType: session.classType,
      startedOn: session.startedOn,
      endedOn: session.endedOn,
      instructorId: session.instructorId,
      instructorName: instructor?.name ?? '-',
    };
  }

  async getSession(id: number) {
    const [session] = await this.classSessionRepository.find({ ids: [id] });

    if (!session) {
      throw new ClassSessionNotFoundException({ id });
    }

    return session;
  }

  private repeatDates(baseDate: string, weekdays: number[], weeks: number) {
    const base = dayjs(baseDate);
    // NOTE: 주의 시작은 월요일 (ISO 요일 1=월 … 7=일)
    const monday = base.subtract((base.day() + 6) % 7, 'day');
    const selected = [...new Set(weekdays)].sort((a, b) => a - b);
    const dates: string[] = [];

    for (let week = 0; week < weeks; week++) {
      for (const weekday of selected) {
        const date = monday.add(week * 7 + weekday - 1, 'day');

        if (!date.isBefore(base, 'day')) {
          dates.push(date.format('YYYY-MM-DD'));
        }
      }
    }

    return dates;
  }

  private async assertNoOverlap(session: ClassSession, instructorName: string) {
    const [conflict] = await this.classSessionRepository.findOverlapping({
      instructorId: session.instructorId,
      startedOn: session.startedOn,
      endedOn: session.endedOn,
      excludeId: session.id,
    });

    if (conflict) {
      throw new ClassSessionOverlapException({ instructorName, when: this.describe(conflict), title: conflict.title });
    }
  }

  private describe(session: ClassSession) {
    const start = dayjs(session.startedOn);

    return `${start.format('M/D')}(${WEEKDAY_LABEL[start.day()]}) ${start.format('HH:mm')}–${dayjs(session.endedOn).format('HH:mm')}`;
  }

  private async getAssignableInstructor(instructorId: number) {
    const [instructor] = await this.instructorRepository.find({ ids: [instructorId] });

    if (!instructor) {
      throw new InstructorNotFoundException({ id: instructorId });
    }

    const [staff] = await this.staffRepository.find({ ids: [instructor.staffId] });

    if (!staff || staff.status === StaffStatus.EXITED) {
      throw new InstructorNotAssignableException({ instructorId });
    }

    return instructor;
  }

  private async assertCanView(staff: Staff, session: ClassSession) {
    if (staff.role !== StaffRole.INSTRUCTOR) {
      return;
    }

    const [mine] = await this.instructorRepository.find({ staffId: staff.id });

    if (!mine || mine.id !== session.instructorId) {
      throw new ForbiddenException({
        serverMessage: `다른 강사의 수업 일정입니다. staffId: ${staff.id}, sessionId: ${session.id}`,
      });
    }
  }

  private async toResponses(sessions: ClassSession[]): Promise<ClassSessionResponse[]> {
    if (!sessions.length) {
      return [];
    }

    const now = today('YYYY-MM-DD HH:mm:ss');
    const instructorIds = [...new Set(sessions.map((session) => session.instructorId))];
    const [instructors, booked] = await Promise.all([
      this.instructorRepository.find({ ids: instructorIds }),
      this.bookedCountReader.count(sessions.map((session) => session.id)),
    ]);
    const nameOf = new Map(instructors.map((instructor) => [instructor.id, instructor.name]));

    return sessions.map((session) => ({
      id: session.id,
      classType: session.classType,
      title: session.title,
      startedOn: session.startedOn,
      endedOn: session.endedOn,
      capacity: session.capacity,
      bookedCount: booked.get(session.id) ?? 0,
      status: session.currentStatus(now),
      canceledReason: session.canceledReason ?? null,
      recurrenceGroupId: session.recurrenceGroupId ?? null,
      instructor: { id: session.instructorId, name: nameOf.get(session.instructorId) ?? '-' },
    }));
  }
}

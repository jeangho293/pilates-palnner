import dayjs, { type Dayjs } from 'dayjs';
import type { EntityManager } from 'typeorm';
import { ClassType } from '@libs/enums';
import type { CalendarDate } from '@libs/types';
import { Staff } from '@modules/staff/domain/staff.entity';
import { Instructor } from '@modules/instructor/domain/instructor.entity';
import { Customer } from '@modules/customer/domain/customer.entity';
import { MembershipProduct } from '@modules/membership-product/domain/membership-product.entity';
import { ClassSession } from '@modules/class-session/domain/class-session.entity';
import {
  Consultation,
  ConsultationChannel,
  ConsultationStage,
  DesiredClassType,
  LeadSource,
} from '@modules/consultation/domain/consultation.entity';
import { ConsultationNote } from '@modules/consultation/domain/consultation-note.entity';
import { ConsultationStageHistory } from '@modules/consultation/domain/consultation-stage-history.entity';
import { Member } from '@modules/member/domain/member.entity';
import { Membership } from '@modules/member/domain/membership.entity';
import { MembershipAdjustment } from '@modules/member/domain/membership-adjustment.entity';

const SEED_TX_ID = 'seed';
const DATETIME = 'YYYY-MM-DD HH:mm:ss';
const at = (d: Dayjs) => d.format(DATETIME) as CalendarDate;

/**
 * 백오피스 MVP2 데모 데이터 — 회원권 상품, 이번 주·다음 주 시간표, 단계별 상담, 회원·회원권.
 * 테이블별로 비어 있을 때만 넣으므로 다시 실행해도 중복되지 않고 기존 데이터를 바꾸지 않는다.
 */
export async function seedDemoMvp2(manager: EntityManager, now: Dayjs) {
  const result = { products: 0, sessions: 0, consultations: 0, members: 0 };
  const admin = await manager.findOneByOrFail(Staff, { email: 'admin@pilates.dev' });
  const managerStaff = await manager.findOneBy(Staff, { email: 'manager@pilates.dev' });

  // ── 회원권 상품 ───────────────────────────────────────────
  if ((await manager.count(MembershipProduct)) === 0) {
    const products = [
      { name: '그룹 10회 / 3개월', classType: ClassType.GROUP, totalCount: 10, validDays: 90, price: 300000 },
      { name: '그룹 20회 / 6개월', classType: ClassType.GROUP, totalCount: 20, validDays: 180, price: 540000 },
      { name: '개인 10회 / 3개월', classType: ClassType.PRIVATE, totalCount: 10, validDays: 90, price: 700000 },
      { name: '그룹 체험 1회', classType: ClassType.GROUP, totalCount: 1, validDays: 7, price: 30000 },
    ].map((args) => MembershipProduct.of(args));
    products[3].stopSale();
    products.forEach((product) => product.setTxId(SEED_TX_ID));
    await manager.save(MembershipProduct, products);
    result.products = products.length;
  }

  // ── 시간표: 이번 주·다음 주 (월~토) ────────────────────────
  if ((await manager.count(ClassSession)) === 0) {
    const byEmail = async (email: string) => {
      const staff = await manager.findOneBy(Staff, { email });
      return staff ? manager.findOneBy(Instructor, { staffId: staff.id }) : null;
    };
    const [sujin, yuna, seoyun, doyun] = await Promise.all(
      ['sujin@pilates.dev', 'yuna@pilates.dev', 'seoyun@pilates.dev', 'doyun@pilates.dev'].map(byEmail)
    );
    // 요일별 시간대 템플릿 (강사별로 겹치지 않게)
    const template: {
      hour: string;
      title: string;
      classType: ClassType;
      instructor: Instructor | null;
      capacity: number;
    }[] = [
      { hour: '07:00', title: '아침 매트 그룹', classType: ClassType.GROUP, instructor: yuna, capacity: 8 },
      { hour: '10:00', title: '기구 그룹 기초', classType: ClassType.GROUP, instructor: seoyun, capacity: 6 },
      { hour: '19:00', title: '기구 그룹 중급', classType: ClassType.GROUP, instructor: sujin, capacity: 6 },
      { hour: '20:00', title: '척추 건강 그룹', classType: ClassType.GROUP, instructor: doyun, capacity: 6 },
      { hour: '20:00', title: '개인 수업', classType: ClassType.PRIVATE, instructor: sujin, capacity: 1 },
    ];
    const monday = now.startOf('day').subtract((now.day() + 6) % 7, 'day');
    const sessions: ClassSession[] = [];

    for (let day = 0; day < 13; day++) {
      if (day === 6) continue; // 일요일 휴무
      const date = monday.add(day, 'day');
      template
        .filter((slot, i) => slot.instructor && (day % 2 === 0 || i !== 4))
        .forEach((slot) => {
          const start = dayjs(`${date.format('YYYY-MM-DD')} ${slot.hour}`);
          const session = ClassSession.of({
            classType: slot.classType,
            title: slot.title,
            instructorId: slot.instructor.id,
            startedOn: at(start),
            endedOn: at(start.add(50, 'minute')),
            capacity: slot.capacity,
            createdById: admin.id,
          });
          session.setTxId(SEED_TX_ID);
          sessions.push(session);
        });
    }

    await manager.save(ClassSession, sessions);
    result.sessions = sessions.length;
  }

  // ── 상담·회원·회원권 ──────────────────────────────────────
  if ((await manager.count(Consultation)) === 0) {
    const products = await manager.find(MembershipProduct, { order: { id: 'ASC' } });
    const group10 = products.find((product) => product.name === '그룹 10회 / 3개월') ?? products[0];
    const sessions = await manager.find(ClassSession, { order: { startedOn: 'ASC' } });
    const nowText = at(now);
    const upcoming = sessions.find((session) => session.classType === ClassType.GROUP && session.startedOn > nowText);
    const past = [...sessions]
      .reverse()
      .find((session) => session.classType === ClassType.GROUP && session.endedOn < nowText);
    const webCustomer = await manager.findOne(Customer, { where: { kakaoId: 'kakao_300014' } });

    interface Demo {
      name: string;
      phoneNumber: string;
      channel: ConsultationChannel;
      desiredClassType: DesiredClassType;
      leadSource: LeadSource;
      path: ConsultationStage[];
      /** 마지막 단계로 바뀐 지 몇 시간 */
      hoursAgo: number;
      assignee?: Staff | null;
      trial?: ClassSession;
      dropReason?: string;
      inquiry?: string;
      notes?: string[];
      customer?: Customer | null;
      enroll?: { startedDaysAgo: number; remaining: number; adjustReason?: string };
    }
    const S = ConsultationStage;
    const demos: Demo[] = [
      {
        name: '정다은',
        phoneNumber: '010-2101-1001',
        channel: ConsultationChannel.WEB,
        customer: webCustomer,
        desiredClassType: DesiredClassType.GROUP,
        leadSource: LeadSource.INSTAGRAM,
        path: [S.APPLIED],
        hoursAgo: 21,
        inquiry: '평일 저녁 그룹 수업이 있나요?',
      },
      {
        name: '박시우',
        phoneNumber: '010-2101-1002',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.PRIVATE,
        leadSource: LeadSource.SEARCH,
        path: [S.APPLIED],
        hoursAgo: 2,
        assignee: admin,
      },
      {
        name: '문지환',
        phoneNumber: '010-2101-1003',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.UNDECIDED,
        leadSource: LeadSource.WALK_IN,
        path: [S.APPLIED],
        hoursAgo: 30,
      },
      {
        name: '윤아름',
        phoneNumber: '010-2101-1004',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.GROUP,
        leadSource: LeadSource.BLOG,
        path: [S.APPLIED, S.CONTACTED],
        hoursAgo: 26,
        assignee: managerStaff,
        notes: ['부재중, 문자 남김.', '통화 완료 — 다음 주 체험 희망.'],
      },
      {
        name: '한예린',
        phoneNumber: '010-2101-1005',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.GROUP,
        leadSource: LeadSource.INSTAGRAM,
        path: [S.APPLIED, S.CONTACTED, S.TRIAL_SCHEDULED],
        hoursAgo: 48,
        assignee: admin,
        trial: upcoming,
        inquiry: '허리가 안 좋은데 기구 수업이 괜찮을까요?',
        notes: ['허리 통증 있음. 기구 그룹 체험 권유.'],
      },
      {
        name: '오세아',
        phoneNumber: '010-2101-1006',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.GROUP,
        leadSource: LeadSource.REFERRAL,
        path: [S.APPLIED, S.CONTACTED, S.TRIAL_SCHEDULED, S.TRIAL_DONE],
        hoursAgo: 20,
        assignee: managerStaff,
        trial: past ?? upcoming,
      },
      {
        name: '강하린',
        phoneNumber: '010-2101-1007',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.GROUP,
        leadSource: LeadSource.INSTAGRAM,
        path: [S.APPLIED, S.CONTACTED, S.ENROLLED],
        hoursAgo: 24 * 9,
        assignee: admin,
        enroll: { startedDaysAgo: 9, remaining: 7, adjustReason: '이전 센터 이용분 정리' },
      },
      {
        name: '최서준',
        phoneNumber: '010-2101-1008',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.GROUP,
        leadSource: LeadSource.SEARCH,
        path: [S.APPLIED, S.CONTACTED, S.ENROLLED],
        hoursAgo: 24 * 60,
        assignee: admin,
        enroll: { startedDaysAgo: 60, remaining: 0, adjustReason: '횟수 모두 사용' },
      },
      {
        name: '류채원',
        phoneNumber: '010-2101-1009',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.GROUP,
        leadSource: LeadSource.BLOG,
        path: [S.APPLIED, S.CONTACTED, S.ENROLLED],
        hoursAgo: 24 * 120,
        assignee: managerStaff,
        enroll: { startedDaysAgo: 120, remaining: 3 },
      },
      {
        name: '서지호',
        phoneNumber: '010-2101-1010',
        channel: ConsultationChannel.PHONE,
        desiredClassType: DesiredClassType.UNDECIDED,
        leadSource: LeadSource.OTHER,
        path: [S.APPLIED, S.CONTACTED, S.DROPPED],
        hoursAgo: 24 * 5,
        assignee: managerStaff,
        dropReason: '거리가 멀다',
      },
    ];

    for (const demo of demos) {
      const lastChangedAt = now.subtract(demo.hoursAgo, 'hour');
      // 단계마다 하루씩 앞당겨 이력 시각을 만든다
      const stepTimes = demo.path.map((_, i) => lastChangedAt.subtract((demo.path.length - 1 - i) * 24, 'hour'));
      const consultation = Consultation.of({
        channel: demo.channel,
        customerId: demo.customer?.id ?? null,
        name: demo.customer?.name ?? demo.name,
        phoneNumber: demo.customer?.phoneNumber ?? demo.phoneNumber,
        desiredClassType: demo.desiredClassType,
        desiredTimeSlot: '평일 저녁',
        leadSource: demo.leadSource,
        inquiry: demo.inquiry ?? null,
        assigneeId: demo.assignee?.id ?? null,
        now: at(stepTimes[0]),
      });
      consultation.stage = demo.path[demo.path.length - 1];
      consultation.stageChangedOn = at(lastChangedAt);
      consultation.dropReason = demo.dropReason ?? null;
      consultation.trialSessionId = demo.trial?.id ?? null;
      consultation.createdAt = stepTimes[0].toDate();
      consultation.setTxId(SEED_TX_ID);
      await manager.save(Consultation, consultation);

      const histories = demo.path.map((stage, i) => {
        const history = ConsultationStageHistory.of({
          consultationId: consultation.id,
          fromStage: i === 0 ? null : demo.path[i - 1],
          toStage: stage,
          changedById: i === 0 && demo.channel === ConsultationChannel.WEB ? null : (demo.assignee ?? admin).id,
          reason: stage === S.DROPPED ? (demo.dropReason ?? null) : null,
        });
        history.createdAt = stepTimes[i].toDate();
        history.setTxId(SEED_TX_ID);
        return history;
      });
      await manager.save(ConsultationStageHistory, histories);

      const notes = (demo.notes ?? []).map((content, i) => {
        const note = ConsultationNote.of({
          consultationId: consultation.id,
          authorId: (demo.assignee ?? admin).id,
          content,
        });
        note.createdAt = stepTimes[0].add(i + 1, 'hour').toDate();
        note.setTxId(SEED_TX_ID);
        return note;
      });
      if (notes.length) await manager.save(ConsultationNote, notes);

      if (demo.enroll) {
        const startedOn = now.subtract(demo.enroll.startedDaysAgo, 'day');
        const member = Member.of({
          name: consultation.name,
          phoneNumber: consultation.phoneNumber,
          sourceConsultationId: consultation.id,
          registeredOn: startedOn.format('YYYY-MM-DD') as CalendarDate,
        });
        member.setTxId(SEED_TX_ID);
        await manager.save(Member, member);

        const membership = Membership.of({
          memberId: member.id,
          product: group10,
          startedOn: startedOn.format('YYYY-MM-DD') as CalendarDate,
          expiredOn: startedOn.add(group10.validDays - 1, 'day').format('YYYY-MM-DD') as CalendarDate,
          paidAmount: group10.price,
          issuedById: (demo.assignee ?? admin).id,
        });
        membership.setTxId(SEED_TX_ID);
        await manager.save(Membership, membership);

        if (demo.enroll.remaining !== membership.remainingCount && demo.enroll.adjustReason) {
          const delta = demo.enroll.remaining - membership.remainingCount;
          const { before, after } = membership.adjust({ delta, reason: demo.enroll.adjustReason });
          const adjustment = MembershipAdjustment.of({
            membershipId: membership.id,
            delta,
            beforeCount: before,
            afterCount: after,
            reason: demo.enroll.adjustReason,
            adjustedById: admin.id,
          });
          adjustment.setTxId(SEED_TX_ID);
          await manager.save(Membership, membership);
          await manager.save(MembershipAdjustment, adjustment);
        } else if (demo.enroll.remaining !== membership.remainingCount) {
          membership.remainingCount = demo.enroll.remaining;
          await manager.save(Membership, membership);
        }

        consultation.memberId = member.id;
        await manager.save(Consultation, consultation);
        result.members++;
      }
      result.consultations++;
    }
  }

  return result;
}

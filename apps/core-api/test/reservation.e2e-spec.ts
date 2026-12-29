import dayjs from 'dayjs';
import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Instructor } from '../src/modules/instructor/domain/instructor.entity';
import { Staff } from '../src/modules/staff/domain/staff.entity';
import { ClassSession } from '../src/modules/class-session/domain/class-session.entity';
import { Membership } from '../src/modules/member/domain/membership.entity';
import { Reservation } from '../src/modules/reservation/domain/reservation.entity';
import { verifyAttendanceToken } from '../src/libs/attendance';

/**
 * 백오피스 MVP3 — PLB-75·77·81·83 예약·출석, PLB-85 홀딩, PLB-87 설정, PLB-89·90 결제·환불, PLB-79 QR
 */
describe('예약·출석·홀딩·결제 (e2e)', () => {
  let ctx: TestContext;
  let admin: string;
  let instructor: string;
  let otherInstructor: string;
  let adminId: number;
  let sujinId: number;
  let yunaId: number;
  let productId: number;
  let privateProductId: number;
  const D = (days: number) => dayjs().add(days, 'day').format('YYYY-MM-DD');
  let phoneSeq = 1000;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
    admin = await login(ctx, DEMO.admin);
    instructor = await login(ctx, DEMO.instructor);
    otherInstructor = await login(ctx, DEMO.otherInstructor);
    const staffs = ctx.dataSource.getRepository(Staff);
    adminId = (await staffs.findOneByOrFail({ email: DEMO.admin.email })).id;
    const instructors = ctx.dataSource.getRepository(Instructor);
    sujinId = (await instructors.findOneByOrFail({ staffId: (await staffs.findOneByOrFail({ email: DEMO.instructor.email })).id })).id;
    yunaId = (await instructors.findOneByOrFail({ staffId: (await staffs.findOneByOrFail({ email: DEMO.otherInstructor.email })).id })).id;
    const product = await ctx
      .http()
      .post('/admins/membership-products')
      .set(bearer(admin))
      .send({ name: '그룹 10회', classType: 'group', totalCount: 10, validDays: 90, price: 300000 })
      .expect(201);
    productId = product.body.data.id;
    const privateProduct = await ctx
      .http()
      .post('/admins/membership-products')
      .set(bearer(admin))
      .send({ name: '개인 5회', classType: 'private', totalCount: 5, validDays: 60, price: 400000 })
      .expect(201);
    privateProductId = privateProduct.body.data.id;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  /** 상담 → 등록 완료로 회원·회원권(현장 결제 포함)을 만든다 */
  const enroll = async (name: string, opts: { productId?: number; paidAmount?: number; startedOn?: string } = {}) => {
    const created = await ctx
      .http()
      .post('/admins/consultations')
      .set(bearer(admin))
      .send({ name, phoneNumber: `010-3000-${phoneSeq++}`, desiredClassType: 'group', leadSource: 'instagram', assigneeId: adminId })
      .expect(201);
    const id = created.body.data.id as number;
    await ctx.http().put(`/admins/consultations/${id}/stage`).set(bearer(admin)).send({ stage: 'contacted' }).expect(200);
    const res = await ctx
      .http()
      .put(`/admins/consultations/${id}/stage`)
      .set(bearer(admin))
      .send({
        stage: 'enrolled',
        enrollment: { productId: opts.productId ?? productId, startedOn: opts.startedOn ?? D(0), paidAmount: opts.paidAmount ?? 300000 },
      })
      .expect(200);
    const memberId = res.body.data.memberId as number;
    const membership = await ctx.dataSource.getRepository(Membership).findOneOrFail({ where: { memberId }, order: { id: 'DESC' } });
    return { memberId, membershipId: membership.id };
  };

  let sessionSeq = 0;
  const createSession = async (opts: { date?: string; capacity?: number; classType?: 'group' | 'private'; instructorId?: number } = {}) => {
    const hour = 6 + (sessionSeq++ % 14);
    const res = await ctx
      .http()
      .post('/admins/class-sessions')
      .set(bearer(admin))
      .send({
        classType: opts.classType ?? 'group',
        title: '예약 테스트 수업',
        instructorId: opts.instructorId ?? sujinId,
        date: opts.date ?? D(7 + Math.floor(sessionSeq / 14)),
        startTime: `${String(hour).padStart(2, '0')}:00`,
        endTime: `${String(hour).padStart(2, '0')}:50`,
        capacity: opts.classType === 'private' ? 1 : (opts.capacity ?? 6),
      })
      .expect(201);
    return res.body.data.sessionIds[0] as number;
  };

  const reserve = (sessionId: number, body: object, token = admin) =>
    ctx.http().post(`/admins/class-sessions/${sessionId}/reservations`).set(bearer(token)).send(body);
  const roster = async (sessionId: number, token = admin) =>
    (await ctx.http().get(`/admins/class-sessions/${sessionId}/roster`).set(bearer(token)).expect(200)).body.data;
  const remaining = async (membershipId: number) =>
    (await ctx.dataSource.getRepository(Membership).findOneByOrFail({ id: membershipId })).remainingCount;
  /** 수업 시각을 지금 기준으로 옮긴다 (취소 마감·종료 시나리오) */
  const moveSession = async (sessionId: number, startOffsetMin: number, durationMin = 50) => {
    const start = dayjs().add(startOffsetMin, 'minute');
    await ctx.dataSource.getRepository(ClassSession).update(sessionId, {
      startedOn: start.format('YYYY-MM-DD HH:mm:00') as never,
      endedOn: start.add(durationMin, 'minute').format('YYYY-MM-DD HH:mm:00') as never,
    });
  };

  describe('센터 설정 (PLB-87)', () => {
    it('저장 전에는 취소 마감 기본 3시간, 바꾸면 바꾼 직원이 남는다', async () => {
      const before = await ctx.http().get('/admins/settings').set(bearer(admin)).expect(200);
      expect(before.body.data).toMatchObject({ cancelDeadlineHours: 3, updatedBy: null });

      await ctx.http().put('/admins/settings').set(bearer(admin)).send({ cancelDeadlineHours: 5 }).expect(200);
      const after = await ctx.http().get('/admins/settings').set(bearer(admin)).expect(200);
      expect(after.body.data).toMatchObject({ cancelDeadlineHours: 5, updatedBy: { id: adminId } });

      await ctx.http().put('/admins/settings').set(bearer(admin)).send({ cancelDeadlineHours: 73 }).expect(400);
      await ctx.http().put('/admins/settings').set(bearer(instructor)).send({ cancelDeadlineHours: 1 }).expect(403);
      await ctx.http().put('/admins/settings').set(bearer(admin)).send({ cancelDeadlineHours: 3 }).expect(200);
    });
  });

  describe('대리 예약·명단 (PLB-75·77)', () => {
    it('시나리오 1: 대리 예약하면 명단에 오르고 1회 차감된다 (만료 가까운 회원권부터)', async () => {
      const { memberId, membershipId } = await enroll('예약회원');
      const sessionId = await createSession();

      const res = await reserve(sessionId, { memberId }).expect(201);
      expect(res.body.data).toMatchObject({ membershipId, remainingCount: 9 });

      const data = await roster(sessionId);
      expect(data.session.bookedCount).toBe(1);
      expect(data.reservations).toEqual([
        expect.objectContaining({
          status: 'reserved',
          member: expect.objectContaining({ id: memberId, name: '예약회원' }),
          reservedBy: expect.objectContaining({ id: adminId }),
        }),
      ]);
    });

    it('같은 회원 중복 예약 409, 정원 초과 409', async () => {
      const a = await enroll('정원A');
      const b = await enroll('정원B');
      const sessionId = await createSession({ capacity: 1 });

      await reserve(sessionId, { memberId: a.memberId }).expect(201);
      expect((await reserve(sessionId, { memberId: a.memberId }).expect(409)).body.data.code).toBe('ALREADY_RESERVED');
      expect((await reserve(sessionId, { memberId: b.memberId }).expect(409)).body.data.code).toBe('SESSION_FULL');
      expect(await remaining(b.membershipId)).toBe(10);
    });

    it('동시 예약이 몰려도 정원을 넘지 않는다 (행 잠금)', async () => {
      const members = await Promise.all([1, 2, 3, 4].map((i) => enroll(`동시${i}`)));
      const sessionId = await createSession({ capacity: 2 });

      const results = await Promise.all(members.map((m) => reserve(sessionId, { memberId: m.memberId })));
      expect(results.filter((r) => r.status === 201)).toHaveLength(2);
      expect(results.filter((r) => r.status === 409)).toHaveLength(2);
      expect(await ctx.dataSource.getRepository(Reservation).countBy({ classSessionId: sessionId })).toBe(2);
    });

    it('수업 종류가 다른 회원권·잔여 0·다른 회원 회원권은 예약할 수 없다', async () => {
      const { memberId, membershipId } = await enroll('조건회원');
      const other = await enroll('남의회원');
      const privateSession = await createSession({ classType: 'private' });
      const group = await createSession();

      expect((await reserve(privateSession, { memberId }).expect(400)).body.data.code).toBe('MEMBERSHIP_NOT_USABLE');
      await reserve(group, { memberId, membershipId: other.membershipId }).expect(400);

      await ctx.dataSource.getRepository(Membership).update(membershipId, { remainingCount: 0 });
      const res = await reserve(group, { memberId, membershipId }).expect(400);
      expect(res.body.data.message).toContain('잔여 횟수');

      const available = await ctx
        .http()
        .get(`/admins/members/${memberId}/available-memberships?classSessionId=${group}`)
        .set(bearer(admin))
        .expect(200);
      expect(available.body.data.memberships).toEqual([expect.objectContaining({ id: membershipId, usable: false })]);
    });

    it('개인 회원권으로 개인 수업을 예약할 수 있다', async () => {
      const { memberId } = await enroll('개인회원', { productId: privateProductId, paidAmount: 400000 });
      const sessionId = await createSession({ classType: 'private' });

      await reserve(sessionId, { memberId }).expect(201);
    });

    it('취소·종료된 수업은 예약할 수 없다', async () => {
      const { memberId } = await enroll('종료수업회원');
      const sessionId = await createSession();
      await moveSession(sessionId, -120);

      expect((await reserve(sessionId, { memberId }).expect(409)).body.data.code).toBe('SESSION_NOT_RESERVABLE');
    });

    it('강사는 자기 수업 명단만 보고, 대리 예약은 못 한다', async () => {
      const { memberId } = await enroll('권한회원');
      const sessionId = await createSession();

      await roster(sessionId, instructor);
      await ctx.http().get(`/admins/class-sessions/${sessionId}/roster`).set(bearer(otherInstructor)).expect(403);
      await reserve(sessionId, { memberId }, instructor).expect(403);
    });
  });

  describe('예약 취소 (PLB-77)', () => {
    it('시나리오 2: 마감 전 취소는 횟수를 돌려준다', async () => {
      const { memberId, membershipId } = await enroll('마감전취소');
      const sessionId = await createSession();
      const { id } = (await reserve(sessionId, { memberId }).expect(201)).body.data;

      const res = await ctx.http().put(`/admins/reservations/${id}/cancel`).set(bearer(admin)).send({}).expect(200);
      expect(res.body.data).toEqual({ countRestored: true, beforeDeadline: true });
      expect(await remaining(membershipId)).toBe(10);
      const data = await roster(sessionId);
      expect(data.reservations[0]).toMatchObject({ status: 'canceled', cancelReason: 'staff', countRestored: true });
      expect(data.session.bookedCount).toBe(0);
    });

    it('마감 후 취소는 직원이 고른 대로 — 기본은 돌려주지 않는다', async () => {
      const { memberId, membershipId } = await enroll('마감후취소');
      const s1 = await createSession();
      const s2 = await createSession();
      const r1 = (await reserve(s1, { memberId }).expect(201)).body.data.id;
      const r2 = (await reserve(s2, { memberId }).expect(201)).body.data.id;
      await moveSession(s1, 60);
      await moveSession(s2, 90);

      const keep = await ctx.http().put(`/admins/reservations/${r1}/cancel`).set(bearer(admin)).send({}).expect(200);
      expect(keep.body.data).toEqual({ countRestored: false, beforeDeadline: false });
      expect(await remaining(membershipId)).toBe(8);

      const give = await ctx.http().put(`/admins/reservations/${r2}/cancel`).set(bearer(admin)).send({ restoreCount: true }).expect(200);
      expect(give.body.data.countRestored).toBe(true);
      expect(await remaining(membershipId)).toBe(9);

      await ctx.http().put(`/admins/reservations/${r2}/cancel`).set(bearer(admin)).send({}).expect(400);
    });

    it('바꾼 취소 마감 설정이 횟수 복구 판단에 쓰인다 (0시간이면 1시간 전 취소도 복구)', async () => {
      const { memberId, membershipId } = await enroll('설정반영');
      const sessionId = await createSession();
      const { id } = (await reserve(sessionId, { memberId }).expect(201)).body.data;
      await moveSession(sessionId, 60);
      await ctx.http().put('/admins/settings').set(bearer(admin)).send({ cancelDeadlineHours: 0 }).expect(200);

      const res = await ctx.http().put(`/admins/reservations/${id}/cancel`).set(bearer(admin)).send({}).expect(200);
      expect(res.body.data).toEqual({ countRestored: true, beforeDeadline: true });
      expect(await remaining(membershipId)).toBe(10);
      await ctx.http().put('/admins/settings').set(bearer(admin)).send({ cancelDeadlineHours: 3 }).expect(200);
    });
  });

  describe('출석 (PLB-81)', () => {
    it('종료된 수업의 예약됨은 명단 조회 때 결석으로 정리되고 횟수는 돌아오지 않는다', async () => {
      const { memberId, membershipId } = await enroll('자동결석');
      const sessionId = await createSession();
      await reserve(sessionId, { memberId }).expect(201);
      await moveSession(sessionId, -120);

      const data = await roster(sessionId);
      expect(data.reservations[0].status).toBe('absent');
      expect(await remaining(membershipId)).toBe(9);
    });

    it('시나리오 3: 결석을 출석으로 보정하면 이력이 남고, 강사는 자기 수업만 보정한다', async () => {
      const { memberId } = await enroll('출석보정');
      const sessionId = await createSession();
      const { id } = (await reserve(sessionId, { memberId }).expect(201)).body.data;
      await moveSession(sessionId, -120);
      await roster(sessionId);

      await ctx
        .http()
        .put(`/admins/reservations/${id}/attendance`)
        .set(bearer(otherInstructor))
        .send({ status: 'attended' })
        .expect(403);
      await ctx
        .http()
        .put(`/admins/reservations/${id}/attendance`)
        .set(bearer(instructor))
        .send({ status: 'attended', reason: '  QR 못 찍음 ' })
        .expect(200);
      await ctx.http().put(`/admins/reservations/${id}/attendance`).set(bearer(admin)).send({ status: 'attended' }).expect(400);

      const data = await roster(sessionId);
      expect(data.reservations[0]).toMatchObject({
        status: 'attended',
        corrections: [expect.objectContaining({ fromStatus: 'absent', toStatus: 'attended', reason: 'QR 못 찍음' })],
      });
    });

    it('취소된 예약은 보정할 수 없다', async () => {
      const { memberId } = await enroll('취소보정');
      const sessionId = await createSession();
      const { id } = (await reserve(sessionId, { memberId }).expect(201)).body.data;
      await ctx.http().put(`/admins/reservations/${id}/cancel`).set(bearer(admin)).send({}).expect(200);

      await ctx.http().put(`/admins/reservations/${id}/attendance`).set(bearer(admin)).send({ status: 'attended' }).expect(400);
    });
  });

  describe('수업 취소 (PLB-83)', () => {
    it('시나리오 4: 수업을 취소하면 예약이 모두 취소되고 횟수가 돌아온다', async () => {
      const a = await enroll('수업취소A');
      const b = await enroll('수업취소B');
      const sessionId = await createSession();
      await reserve(sessionId, { memberId: a.memberId }).expect(201);
      await reserve(sessionId, { memberId: b.memberId }).expect(201);

      const res = await ctx.http().put(`/admins/class-sessions/${sessionId}/cancel`).set(bearer(admin)).send({ reason: '강사 병가' }).expect(200);
      expect(res.body.data.canceledReservations).toBe(2);
      expect(await remaining(a.membershipId)).toBe(10);
      expect(await remaining(b.membershipId)).toBe(10);
      const data = await roster(sessionId);
      expect(data.reservations.map((r: { cancelReason: string }) => r.cancelReason)).toEqual(['session_canceled', 'session_canceled']);
    });
  });

  describe('홀딩 (PLB-85)', () => {
    it('홀딩하면 만료일이 늘고, 홀딩 기간 수업은 예약할 수 없다', async () => {
      const { memberId, membershipId } = await enroll('홀딩회원');
      const before = (await ctx.dataSource.getRepository(Membership).findOneByOrFail({ id: membershipId })).expiredOn;

      const res = await ctx
        .http()
        .post(`/admins/memberships/${membershipId}/holdings`)
        .set(bearer(admin))
        .send({ startedOn: D(10), days: 7, reason: '여행' })
        .expect(201);
      expect(res.body.data.expiredOn).toBe(dayjs(before).add(7, 'day').format('YYYY-MM-DD'));

      const inHolding = await createSession({ date: D(12) });
      expect((await reserve(inHolding, { memberId }).expect(400)).body.data.message).toContain('홀딩');

      const detail = (await ctx.http().get(`/admins/members/${memberId}`).set(bearer(admin)).expect(200)).body.data;
      expect(detail.memberships[0].holdings).toEqual([expect.objectContaining({ days: 7, status: 'holding', reason: '여행' })]);
    });

    it('겹치는 홀딩 409, 31일 400, 지난 날짜 400, 기간 안 예약이 있으면 409', async () => {
      const { memberId, membershipId } = await enroll('홀딩검증');
      const url = `/admins/memberships/${membershipId}/holdings`;
      await ctx.http().post(url).set(bearer(admin)).send({ startedOn: D(20), days: 5 }).expect(201);

      expect((await ctx.http().post(url).set(bearer(admin)).send({ startedOn: D(22), days: 5 }).expect(409)).body.data.code).toBe(
        'HOLDING_OVERLAP'
      );
      await ctx.http().post(url).set(bearer(admin)).send({ startedOn: D(40), days: 31 }).expect(400);
      await ctx.http().post(url).set(bearer(admin)).send({ startedOn: D(-1), days: 3 }).expect(400);

      const sessionId = await createSession({ date: D(8) });
      await reserve(sessionId, { memberId }).expect(201);
      expect((await ctx.http().post(url).set(bearer(admin)).send({ startedOn: D(7), days: 3 }).expect(409)).body.data.code).toBe(
        'HOLDING_HAS_RESERVATIONS'
      );
    });

    it('조기 해제하면 쓰지 않은 일수만큼 만료일이 당겨진다', async () => {
      const { membershipId } = await enroll('홀딩해제');
      const original = (await ctx.dataSource.getRepository(Membership).findOneByOrFail({ id: membershipId })).expiredOn;
      const hold = await ctx
        .http()
        .post(`/admins/memberships/${membershipId}/holdings`)
        .set(bearer(admin))
        .send({ startedOn: D(0), days: 10 })
        .expect(201);

      const res = await ctx.http().put(`/admins/membership-holdings/${hold.body.data.id}/release`).set(bearer(admin)).expect(200);
      // 오늘 시작한 홀딩을 오늘 해제 → 10일 모두 돌려받아 원래 만료일로
      expect(res.body.data).toEqual({ expiredOn: original, returnedDays: 10 });
      await ctx.http().put(`/admins/membership-holdings/${hold.body.data.id}/release`).set(bearer(admin)).expect(400);
    });
  });

  describe('결제·환불 (PLB-89·90)', () => {
    it('등록 완료의 현장 결제가 결제 내역에 남는다', async () => {
      const { memberId } = await enroll('결제기록', { paidAmount: 270000 });

      const list = await ctx.http().get('/admins/payments/search?keyword=결제기록').set(bearer(admin)).expect(200);
      expect(list.body.data.payments).toEqual([
        expect.objectContaining({ member: { id: memberId, name: '결제기록' }, method: 'onsite', status: 'paid', amount: 270000 }),
      ]);
    });

    it('시나리오 5: 사용한 횟수만큼 빼고 환불 — 회원권은 환불, 남은 예약은 취소된다', async () => {
      const { memberId, membershipId } = await enroll('환불회원', { paidAmount: 299999 });
      const used = await createSession();
      await reserve(used, { memberId }).expect(201);
      await reserve(await createSession(), { memberId }).expect(201);
      await ctx.dataSource.getRepository(Reservation).update({ classSessionId: used }, { status: 'attended' as never });
      const paymentId = (await ctx.http().get('/admins/payments/search?keyword=환불회원').set(bearer(admin)).expect(200)).body.data.payments[0].id;

      const preview = (await ctx.http().get(`/admins/payments/${paymentId}`).set(bearer(admin)).expect(200)).body.data;
      // 잔여 8/10 → floor(299999 × 8 / 10) = 239999
      expect(preview.refundPreview).toEqual({ amount: 239999, remainingCount: 8, totalCount: 10 });

      await ctx.http().post(`/admins/payments/${paymentId}/refund`).set(bearer(admin)).send({ reason: ' ' }).expect(400);
      const res = await ctx.http().post(`/admins/payments/${paymentId}/refund`).set(bearer(admin)).send({ reason: '이사' }).expect(201);
      expect(res.body.data).toEqual({ refundedAmount: 239999, canceledReservations: 1 });

      const after = (await ctx.http().get(`/admins/payments/${paymentId}`).set(bearer(admin)).expect(200)).body.data;
      expect(after).toMatchObject({ status: 'refunded', refund: { amount: 239999, reason: '이사' }, membership: { status: 'refunded' } });
      expect((await ctx.http().post(`/admins/payments/${paymentId}/refund`).set(bearer(admin)).send({ reason: '또' }).expect(409)).body.data.code).toBe(
        'PAYMENT_ALREADY_REFUNDED'
      );
      expect((await reserve(await createSession(), { memberId, membershipId }).expect(400)).body.data.message).toContain('환불');
    });

    it('동시에 두 번 환불해도 한 번만 된다', async () => {
      await enroll('이중환불');
      const paymentId = (await ctx.http().get('/admins/payments/search?keyword=이중환불').set(bearer(admin)).expect(200)).body.data.payments[0].id;

      const results = await Promise.all(
        [1, 2].map(() => ctx.http().post(`/admins/payments/${paymentId}/refund`).set(bearer(admin)).send({ reason: '중복' }))
      );
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    });

    it('강사는 결제·설정·QR에 접근할 수 없다', async () => {
      await ctx.http().get('/admins/payments/search').set(bearer(instructor)).expect(403);
      await ctx.http().get('/admins/settings').set(bearer(instructor)).expect(403);
      await ctx.http().get('/admins/attendance-qr').set(bearer(instructor)).expect(403);
    });
  });

  describe('출석 QR (PLB-79)', () => {
    it('오늘 날짜의 토큰을 주고, 다른 날짜로는 검증되지 않는다', async () => {
      const res = await ctx.http().get('/admins/attendance-qr').set(bearer(admin)).expect(200);
      const { date, token, checkInPath } = res.body.data;
      const secret = process.env.JWT_SECRET as string;

      expect(date).toBe(D(0));
      expect(checkInPath).toContain(token);
      expect(verifyAttendanceToken(token, date, secret)).toBe(true);
      expect(verifyAttendanceToken(token, D(1), secret)).toBe(false);
      expect(verifyAttendanceToken('forged', date, secret)).toBe(false);
    });
  });
});

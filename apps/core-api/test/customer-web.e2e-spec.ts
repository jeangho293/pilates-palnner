import dayjs from 'dayjs';
import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Instructor } from '../src/modules/instructor/domain/instructor.entity';
import { Staff } from '../src/modules/staff/domain/staff.entity';
import { Customer } from '../src/modules/customer/domain/customer.entity';
import { Consultation } from '../src/modules/consultation/domain/consultation.entity';

/**
 * 고객 웹 MVP1 — PLW-7·8 로그인·내 정보, PLW-10·12·14 공개 정보, PLW-16·17 상담 신청, PLW-21 권한 경계
 */
describe('고객 웹 API (e2e)', () => {
  let ctx: TestContext;
  let admin: string;
  let sujinId: number;
  const D = (days: number) => dayjs().add(days, 'day').format('YYYY-MM-DD');

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
    admin = await login(ctx, DEMO.admin);
    const staff = await ctx.dataSource.getRepository(Staff).findOneByOrFail({ email: DEMO.instructor.email });
    sujinId = (await ctx.dataSource.getRepository(Instructor).findOneByOrFail({ staffId: staff.id })).id;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const devLogin = async (key: string, name?: string) =>
    (await ctx.http().post('/customers/auth/dev-login').send({ key, name }).expect(201)).body.data as {
      accessToken: string;
      isNew: boolean;
      needsProfile: boolean;
    };
  /** 로그인 + 정보 확인까지 마친 고객 토큰 */
  const readyCustomer = async (key: string, phone = '010-2222-3333') => {
    const { accessToken } = await devLogin(key, key);
    await ctx.http().put('/customers/me').set(bearer(accessToken)).send({ name: key, phoneNumber: phone, agreePrivacy: true }).expect(200);
    return accessToken;
  };
  const apply = (token: string, body: object = { desiredClassType: 'group', desiredTimeSlot: '평일 저녁', leadSource: 'instagram' }) =>
    ctx.http().post('/customers/me/consultations').set(bearer(token)).send(body);

  describe('로그인·내 정보 (PLW-7·8)', () => {
    it('처음 로그인하면 고객이 생기고 정보 확인이 필요하다. 다시 로그인하면 같은 고객', async () => {
      const first = await devLogin('new-customer', '처음고객');
      expect(first).toMatchObject({ isNew: true, needsProfile: true });
      const again = await devLogin('new-customer');
      expect(again.isNew).toBe(false);

      const me = await ctx.http().get('/customers/me').set(bearer(first.accessToken)).expect(200);
      expect(me.body.data).toMatchObject({ name: '처음고객', phoneNumber: null, privacyAgreedOn: null, needsProfile: true });
    });

    it('정보 확인: 번호 형식 검증, 동의하면 시각이 남고 번호가 정리된다', async () => {
      const { accessToken } = await devLogin('profile-customer');
      await ctx.http().put('/customers/me').set(bearer(accessToken)).send({ name: '정보', phoneNumber: '12345' }).expect(400);

      const res = await ctx.http().put('/customers/me').set(bearer(accessToken)).send({ name: ' 정보 ', phoneNumber: '01055556666', agreePrivacy: true }).expect(200);
      expect(res.body.data).toMatchObject({ name: '정보', phoneNumber: '010-5555-6666', needsProfile: false });
      expect(res.body.data.privacyAgreedOn).toEqual(expect.any(String));
    });

    it('카카오 키가 없으면 로그인 설정이 꺼져 있고 카카오 로그인은 503', async () => {
      const config = await ctx.http().get('/customers/auth/config').expect(200);
      expect(config.body.data).toEqual({ kakao: false, devLogin: true });
      const res = await ctx.http().post('/customers/auth/kakao').send({ code: 'x', redirectUri: 'http://localhost:8000/auth/kakao' }).expect(503);
      expect(res.body.data.code).toBe('KAKAO_LOGIN_DISABLED');
    });
  });

  describe('공개 정보 (PLW-10·12·14)', () => {
    it('판매 중인 회원권 상품만 보인다', async () => {
      const on = await ctx.http().post('/admins/membership-products').set(bearer(admin)).send({ name: '공개 그룹 10회', classType: 'group', totalCount: 10, validDays: 90, price: 300000 }).expect(201);
      const off = await ctx.http().post('/admins/membership-products').set(bearer(admin)).send({ name: '중지 상품', classType: 'group', totalCount: 1, validDays: 7, price: 10000 }).expect(201);
      await ctx.http().put(`/admins/membership-products/${off.body.data.id}/stop`).set(bearer(admin)).expect(200);

      const res = await ctx.http().get('/public/membership-products').expect(200);
      const ids = res.body.data.products.map((p: { id: number }) => p.id);
      expect(ids).toContain(on.body.data.id);
      expect(ids).not.toContain(off.body.data.id);
    });

    it('공개 강사만 목록·상세에 보이고, 비공개 강사 상세는 404', async () => {
      const list = await ctx.http().get('/public/instructors').expect(200);
      expect(list.body.data.instructors.map((i: { id: number }) => i.id)).toContain(sujinId);
      expect(list.body.data.instructors[0]).not.toHaveProperty('staffId');

      const hidden = await ctx.dataSource.getRepository(Instructor).findOneByOrFail({ isPublic: false });
      expect(list.body.data.instructors.map((i: { id: number }) => i.id)).not.toContain(hidden.id);
      await ctx.http().get(`/public/instructors/${hidden.id}`).expect(404);

      const detail = await ctx.http().get(`/public/instructors/${sujinId}`).expect(200);
      expect(detail.body.data).toMatchObject({ id: sujinId, sessions: expect.any(Array) });
    });

    it('공개 시간표: 남은 자리 = 정원 − 배정, 14일 넘는 기간은 400', async () => {
      const created = await ctx.http().post('/admins/class-sessions').set(bearer(admin)).send({
        classType: 'group', title: '공개 수업', instructorId: sujinId, date: D(3), startTime: '19:00', endTime: '19:50', capacity: 4,
      }).expect(201);
      const sessionId = created.body.data.sessionIds[0];
      // 체험 배정 1명
      const c = await ctx.http().post('/admins/consultations').set(bearer(admin)).send({ name: '체험', phoneNumber: '010-9000-0001', desiredClassType: 'group', leadSource: 'blog' }).expect(201);
      await ctx.http().put(`/admins/consultations/${c.body.data.id}/stage`).set(bearer(admin)).send({ stage: 'contacted' }).expect(200);
      await ctx.http().put(`/admins/consultations/${c.body.data.id}/stage`).set(bearer(admin)).send({ stage: 'trial_scheduled', trialSessionId: sessionId }).expect(200);

      const res = await ctx.http().get(`/public/class-sessions?from=${D(0)}&to=${D(6)}`).expect(200);
      const s = res.body.data.sessions.find((x: { id: number }) => x.id === sessionId);
      expect(s).toMatchObject({ capacity: 4, remainingSeats: 3, status: 'scheduled', instructor: { id: sujinId } });
      expect(s).not.toHaveProperty('bookedCount');

      await ctx.http().get(`/public/class-sessions?from=${D(0)}&to=${D(20)}`).expect(400);
    });
  });

  describe('상담 신청 (PLW-16·17)', () => {
    it('시나리오 2·3: 정보 확인 전에는 신청이 막히고, 신청하면 CRM에 고객 웹·신청 단계로 들어간다', async () => {
      const { accessToken } = await devLogin('apply-customer', '신청고객');
      expect((await apply(accessToken).expect(400)).body.data.code).toBe('CUSTOMER_PROFILE_REQUIRED');

      await ctx.http().put('/customers/me').set(bearer(accessToken)).send({ name: '신청고객', phoneNumber: '010-7777-1234', agreePrivacy: true }).expect(200);
      const res = await apply(accessToken, { desiredClassType: 'private', desiredTimeSlot: '주말', leadSource: 'search', inquiry: ' 허리 통증 ' }).expect(201);

      const board = await ctx.http().get('/admins/consultations/board?channel=web').set(bearer(admin)).expect(200);
      expect(board.body.data.consultations).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: res.body.data.id, name: '신청고객', stage: 'applied', channel: 'web' })])
      );
      const saved = await ctx.dataSource.getRepository(Consultation).findOneByOrFail({ id: res.body.data.id });
      expect(saved).toMatchObject({ phoneNumber: '010-7777-1234', inquiry: '허리 통증' });
    });

    it('시나리오 4: 유입경로·희망 시간대가 없으면 400', async () => {
      const token = await readyCustomer('missing-field');
      await apply(token, { desiredClassType: 'group', desiredTimeSlot: '평일' }).expect(400);
      await apply(token, { desiredClassType: 'group', desiredTimeSlot: '  ', leadSource: 'blog' }).expect(400);
    });

    it('시나리오 6: 진행 중인 신청이 있으면 409, 동시에 두 번 눌러도 하나만 생긴다', async () => {
      const token = await readyCustomer('dup-customer');
      const results = await Promise.all([apply(token), apply(token)]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      expect((await apply(token).expect(409)).body.data.code).toBe('CONSULTATION_IN_PROGRESS');

      const customer = await ctx.dataSource.getRepository(Customer).findOneByOrFail({ kakaoId: 'dev-dup-customer' });
      expect(await ctx.dataSource.getRepository(Consultation).countBy({ customerId: customer.id })).toBe(1);
    });

    it('시나리오 5: 체험 수업을 배정하면 내 상담 신청에 단계와 수업 일정이 보인다. 이탈하면 다시 신청할 수 있다', async () => {
      const token = await readyCustomer('trial-customer');
      const empty = await ctx.http().get('/customers/me/consultations/current').set(bearer(token)).expect(200);
      expect(empty.body.data).toEqual({ consultation: null });

      const { id } = (await apply(token).expect(201)).body.data;
      const session = await ctx.http().post('/admins/class-sessions').set(bearer(admin)).send({
        classType: 'group', title: '체험 배정 수업', instructorId: sujinId, date: D(4), startTime: '20:00', endTime: '20:50', capacity: 6,
      }).expect(201);
      await ctx.http().put(`/admins/consultations/${id}/stage`).set(bearer(admin)).send({ stage: 'contacted' }).expect(200);
      await ctx.http().put(`/admins/consultations/${id}/stage`).set(bearer(admin)).send({ stage: 'trial_scheduled', trialSessionId: session.body.data.sessionIds[0] }).expect(200);

      const current = await ctx.http().get('/customers/me/consultations/current').set(bearer(token)).expect(200);
      expect(current.body.data.consultation).toMatchObject({
        id,
        stage: 'trial_scheduled',
        inProgress: true,
        trialSession: { title: '체험 배정 수업', instructorName: expect.any(String), startedOn: `${D(4)} 20:00:00` },
      });

      await ctx.http().put(`/admins/consultations/${id}/stage`).set(bearer(admin)).send({ stage: 'dropped', dropReason: '시간 안 맞음' }).expect(200);
      await apply(token).expect(201);
    });

    it('다른 고객의 신청은 보이지 않는다', async () => {
      const a = await readyCustomer('owner-a');
      const b = await readyCustomer('owner-b');
      await apply(a).expect(201);
      const res = await ctx.http().get('/customers/me/consultations/current').set(bearer(b)).expect(200);
      expect(res.body.data.consultation).toBeNull();
    });

    it('신청 시각(createdAt)은 실제 신청한 순간이다 — DB 시간대와 서버 시간대가 달라도 어긋나지 않는다', async () => {
      const token = await readyCustomer('created-at-customer');
      const before = Date.now();
      await apply(token).expect(201);
      const after = Date.now();

      const res = await ctx.http().get('/customers/me/consultations/current').set(bearer(token)).expect(200);
      const createdAt = new Date(res.body.data.consultation.createdAt).getTime();
      // DB는 초 이하를 잘라 저장할 수 있으니 1초 여유
      expect(createdAt).toBeGreaterThanOrEqual(before - 1000);
      expect(createdAt).toBeLessThanOrEqual(after + 1000);
    });
  });

  describe('권한 경계 (PLW-21)', () => {
    it('고객 토큰으로 관리자 API, 직원 토큰으로 고객 API에 접근할 수 없다', async () => {
      const { accessToken } = await devLogin('boundary');
      await ctx.http().get('/admins/auth/me').set(bearer(accessToken)).expect(401);
      await ctx.http().get('/admins/customers/search').set(bearer(accessToken)).expect(401);
      await ctx.http().get('/customers/me').set(bearer(admin)).expect(401);
      await apply(admin).expect(401);
    });

    it('로그인이 필요한 고객 API는 토큰 없이 401, 공개 API는 토큰 없이 200', async () => {
      await ctx.http().get('/customers/me').expect(401);
      await ctx.http().get('/customers/me/consultations/current').expect(401);
      await ctx.http().post('/customers/me/consultations').send({}).expect(401);
      await ctx.http().get('/public/instructors').expect(200);
      await ctx.http().get('/public/membership-products').expect(200);
    });
  });
});

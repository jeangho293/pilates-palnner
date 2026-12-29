import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Instructor } from '../src/modules/instructor/domain/instructor.entity';
import { Staff } from '../src/modules/staff/domain/staff.entity';
import { ClassSession } from '../src/modules/class-session/domain/class-session.entity';

/**
 * PLB-46 수업 일정 생성·반복 생성, PLB-47 조회·강사 변경·취소
 * 2027-03-02는 화요일이다.
 */
describe('시간표 (e2e)', () => {
  let ctx: TestContext;
  let admin: string;
  let instructorToken: string;
  let sujin: number;
  let yuna: number;
  let minji: number;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
    admin = await login(ctx, DEMO.admin);
    instructorToken = await login(ctx, DEMO.instructor);
    const idOf = async (email: string) => {
      const staff = await ctx.dataSource.getRepository(Staff).findOneByOrFail({ email });
      return (await ctx.dataSource.getRepository(Instructor).findOneByOrFail({ staffId: staff.id })).id;
    };
    sujin = await idOf(DEMO.instructor.email);
    yuna = await idOf(DEMO.otherInstructor.email);
    minji = await idOf(DEMO.exited.email);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const session = (overrides: Record<string, unknown> = {}) => ({
    classType: 'group',
    title: '기구 그룹',
    instructorId: sujin,
    date: '2027-03-02',
    startTime: '19:00',
    endTime: '19:50',
    capacity: 6,
    ...overrides,
  });
  const create = (body: object) => ctx.http().post('/admins/class-sessions').set(bearer(admin)).send(body);
  const list = (token: string, query: Record<string, string | number>) =>
    ctx.http().get('/admins/class-sessions').query(query).set(bearer(token));

  describe('생성 (PLB-46)', () => {
    it('매주 화·목 19시 4주 반복 → 수업 일정 8개가 같은 묶음으로 생긴다 (시나리오 3)', async () => {
      const res = await create(session({ repeat: { weekdays: [2, 4], weeks: 4 } })).expect(201);

      expect(res.body.data.count).toBe(8);
      const rows = await ctx.dataSource
        .getRepository(ClassSession)
        .findBy({ recurrenceGroupId: res.body.data.recurrenceGroupId });
      expect(rows.map((row) => row.startedOn).sort()).toEqual([
        '2027-03-02 19:00:00',
        '2027-03-04 19:00:00',
        '2027-03-09 19:00:00',
        '2027-03-11 19:00:00',
        '2027-03-16 19:00:00',
        '2027-03-18 19:00:00',
        '2027-03-23 19:00:00',
        '2027-03-25 19:00:00',
      ]);
    });

    it('같은 강사를 같은 시간에 배정하면 409와 겹친 수업 안내 (시나리오 4)', async () => {
      const res = await create(
        session({ date: '2027-03-09', startTime: '19:30', endTime: '20:20', title: '매트 그룹' })
      ).expect(409);

      expect(res.body.data.code).toBe('CLASS_SESSION_OVERLAP');
      expect(res.body.data.message).toContain("3/9(화) 19:00–19:50에 이미 '기구 그룹'");
    });

    it('반복 중 하나라도 겹치면 아무것도 만들지 않는다', async () => {
      const before = await ctx.dataSource.getRepository(ClassSession).count();

      await create(session({ date: '2027-03-01', repeat: { weekdays: [1, 2], weeks: 2 } })).expect(409);

      expect(await ctx.dataSource.getRepository(ClassSession).count()).toBe(before);
    });

    it('다른 강사는 같은 시간에 배정할 수 있고, 끝나는 시각에 바로 시작하는 수업은 겹치지 않는다', async () => {
      await create(session({ instructorId: yuna })).expect(201);
      await create(session({ startTime: '19:50', endTime: '20:40', title: '연속 수업' })).expect(201);
    });

    it('개인 수업은 정원 1로 저장된다', async () => {
      const res = await create(
        session({ classType: 'private', title: '개인 수업', date: '2027-03-03', capacity: 6 })
      ).expect(201);

      const [row] = await ctx.dataSource.getRepository(ClassSession).findBy({ id: res.body.data.sessionIds[0] });
      expect(row.capacity).toBe(1);
    });

    it('입력 검증: 12주 초과·종료가 시작보다 앞섬·퇴사 강사', async () => {
      await create(session({ repeat: { weekdays: [2], weeks: 13 } })).expect(400);
      const time = await create(session({ date: '2027-04-06', startTime: '20:00', endTime: '19:00' })).expect(400);
      const exited = await create(session({ date: '2027-04-06', instructorId: minji })).expect(400);

      expect(time.body.data.code).toBe('CLASS_SESSION_INVALID_TIME');
      expect(exited.body.data.code).toBe('INSTRUCTOR_NOT_ASSIGNABLE');
    });
  });

  describe('조회·변경·취소 (PLB-47)', () => {
    it('관리자는 기간의 모든 수업을, 강사는 자기 수업만 본다', async () => {
      const all = await list(admin, { from: '2027-03-01', to: '2027-03-07' }).expect(200);
      const mine = await list(instructorToken, { from: '2027-03-01', to: '2027-03-07', instructorId: yuna }).expect(
        200
      );

      const instructorsInAll = new Set(
        all.body.data.sessions.map((s: { instructor: { id: number } }) => s.instructor.id)
      );
      expect(instructorsInAll).toEqual(new Set([sujin, yuna]));
      expect(mine.body.data.sessions.every((s: { instructor: { id: number } }) => s.instructor.id === sujin)).toBe(
        true
      );
    });

    it('강사가 다른 강사의 수업 상세를 보면 403', async () => {
      const all = await list(admin, { from: '2027-03-01', to: '2027-03-07', instructorId: yuna }).expect(200);

      await ctx
        .http()
        .get(`/admins/class-sessions/${all.body.data.sessions[0].id}`)
        .set(bearer(instructorToken))
        .expect(403);
    });

    it('강사 변경은 겹침을 검사한다', async () => {
      const yunaSession = (await list(admin, { from: '2027-03-02', to: '2027-03-02', instructorId: yuna }).expect(200))
        .body.data.sessions[0];

      const res = await ctx
        .http()
        .put(`/admins/class-sessions/${yunaSession.id}/instructor`)
        .set(bearer(admin))
        .send({ instructorId: sujin })
        .expect(409);
      expect(res.body.data.code).toBe('CLASS_SESSION_OVERLAP');
    });

    it('취소하면 사유와 함께 취소됨이 되고, 같은 시간에 다시 배정할 수 있다', async () => {
      const target = (await list(admin, { from: '2027-03-04', to: '2027-03-04', instructorId: sujin }).expect(200)).body
        .data.sessions[0];

      await ctx
        .http()
        .put(`/admins/class-sessions/${target.id}/cancel`)
        .set(bearer(admin))
        .send({ reason: '' })
        .expect(400);
      await ctx
        .http()
        .put(`/admins/class-sessions/${target.id}/cancel`)
        .set(bearer(admin))
        .send({ reason: '강사 사정' })
        .expect(200);

      const detail = await ctx.http().get(`/admins/class-sessions/${target.id}`).set(bearer(admin)).expect(200);
      expect(detail.body.data).toMatchObject({ status: 'canceled', canceledReason: '강사 사정' });
      await ctx
        .http()
        .put(`/admins/class-sessions/${target.id}/cancel`)
        .set(bearer(admin))
        .send({ reason: '다시' })
        .expect(400);
      await create(session({ date: '2027-03-04', title: '대체 수업' })).expect(201);
    });

    it('강사는 수업을 만들거나 취소할 수 없다', async () => {
      await ctx
        .http()
        .post('/admins/class-sessions')
        .set(bearer(instructorToken))
        .send(session({ date: '2027-05-04' }))
        .expect(403);
    });

    it('조회 기간은 62일까지', async () => {
      await list(admin, { from: '2027-01-01', to: '2027-04-30' }).expect(400);
    });
  });
});

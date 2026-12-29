import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Staff, StaffStatus } from '../src/modules/staff/domain/staff.entity';

/**
 * PLB-17 로그인·로그아웃 API, PLB-18 로그인 1일 후 만료
 */
describe('직원 로그인 (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const findStaff = (email: string) =>
    ctx.dataSource
      .getRepository(Staff)
      .findOneOrFail({ where: { email }, select: { id: true, status: true, password: true, lastLoginOn: true } });

  it('로그인에 성공하면 accessToken을 주고 마지막 로그인 시각을 기록한다', async () => {
    const before = await findStaff(DEMO.admin.email);

    const res = await ctx.http().post('/admins/auth/login').send(DEMO.admin).expect(201);

    expect(typeof res.body.data.accessToken).toBe('string');
    const after = await findStaff(DEMO.admin.email);
    expect(after.lastLoginOn).not.toBe(before.lastLoginOn);
  });

  it('비밀번호가 틀리거나 없는 이메일이면 같은 코드(401 STAFF_CANT_LOGIN)로 거부한다', async () => {
    const wrong = await ctx
      .http()
      .post('/admins/auth/login')
      .send({ ...DEMO.admin, password: 'wrong-password' });
    const unknown = await ctx
      .http()
      .post('/admins/auth/login')
      .send({ email: 'nobody@pilates.dev', password: 'whatever1' });

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.data.code).toBe('STAFF_CANT_LOGIN');
    expect(unknown.body.data.code).toBe('STAFF_CANT_LOGIN');
  });

  it('퇴사 직원은 비밀번호가 맞아도 403 ACCOUNT_EXITED로 거부한다 (화면이 구분해 안내)', async () => {
    const res = await ctx.http().post('/admins/auth/login').send(DEMO.exited).expect(403);

    expect(res.body.data.code).toBe('ACCOUNT_EXITED');
  });

  it('준비 상태 직원이 처음 로그인하면 활성 상태가 된다', async () => {
    expect((await findStaff(DEMO.ready.email)).status).toBe(StaffStatus.READY);

    await login(ctx, DEMO.ready);

    expect((await findStaff(DEMO.ready.email)).status).toBe(StaffStatus.ACTIVE);
  });

  it('DB에는 비밀번호 원문이 아니라 해시가 저장된다', async () => {
    const staff = await findStaff(DEMO.admin.email);

    expect(staff.password).not.toBe(DEMO.admin.password);
    expect(staff.password).toMatch(/^\$2[aby]\$/);
  });

  it('내 정보(me)는 토큰의 직원 정보를 주고, 비밀번호는 주지 않는다', async () => {
    const token = await login(ctx, DEMO.instructor);

    const res = await ctx.http().get('/admins/auth/me').set(bearer(token)).expect(200);

    expect(res.body.data).toMatchObject({ email: DEMO.instructor.email, role: 'instructor', status: 'active' });
    expect(res.body.data.password).toBeUndefined();
  });

  it('토큰이 없거나 잘못되면 401 UNAUTHORIZED', async () => {
    const none = await ctx.http().get('/admins/auth/me').expect(401);
    const broken = await ctx.http().get('/admins/auth/me').set(bearer('not-a-token')).expect(401);

    expect(none.body.data.code).toBe('UNAUTHORIZED');
    expect(broken.body.data.code).toBe('UNAUTHORIZED');
  });

  describe('로그인 1일 후 만료 (시간 조작)', () => {
    const HOUR = 60 * 60 * 1000;

    it('발급 후 23시간이 지나도 로그인이 유지된다', async () => {
      const token = await login(ctx, DEMO.admin);
      const issuedAt = Date.now();
      jest.spyOn(Date, 'now').mockReturnValue(issuedAt + 23 * HOUR);

      await ctx.http().get('/admins/auth/me').set(bearer(token)).expect(200);
    });

    it('발급 후 1일이 지나면 다음 요청이 401 SESSION_EXPIRED로 거부된다', async () => {
      const token = await login(ctx, DEMO.admin);
      const issuedAt = Date.now();
      jest.spyOn(Date, 'now').mockReturnValue(issuedAt + 24 * HOUR + 1000);

      const res = await ctx.http().get('/admins/auth/me').set(bearer(token)).expect(401);

      expect(res.body.data.code).toBe('SESSION_EXPIRED');
    });
  });

  it('퇴사 처리되면 그 직원의 기존 토큰도 다음 요청부터 401이 된다', async () => {
    const token = await login(ctx, DEMO.otherInstructor);
    await ctx.dataSource
      .getRepository(Staff)
      .update({ email: DEMO.otherInstructor.email }, { status: StaffStatus.EXITED });

    await ctx.http().get('/admins/auth/me').set(bearer(token)).expect(401);
  });
});

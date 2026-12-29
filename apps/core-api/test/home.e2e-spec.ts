import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';

/**
 * PLB-15 홈 요약 API — 같은 엔드포인트, 역할별 응답
 */
describe('홈 요약 (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('관리자는 직원·강사 프로필·고객 숫자를 받는다', async () => {
    const token = await login(ctx, DEMO.admin);

    const res = await ctx.http().get('/admins/home/summary').set(bearer(token)).expect(200);

    expect(res.body.data).toEqual({
      role: 'admin',
      staff: { ready: 1, active: 8, exited: 1, admins: 2, instructors: 6 },
      instructors: { public: 4, private: 4, total: 8, needsWriting: 2 },
      customers: { thisWeek: 6, total: 36 },
    });
  });

  it('강사는 자기 프로필 요약만 받는다', async () => {
    const token = await login(ctx, DEMO.instructor);

    const res = await ctx.http().get('/admins/home/summary').set(bearer(token)).expect(200);

    expect(res.body.data).toEqual({
      role: 'instructor',
      profile: {
        id: expect.any(Number),
        name: '이수진',
        profileImageUrl: null,
        isPublic: true,
        specialties: ['재활', '체형 교정'],
        updatedAt: expect.any(String),
      },
    });
    expect(res.body.data.staff).toBeUndefined();
  });

  it('로그인하지 않으면 401', async () => {
    await ctx.http().get('/admins/home/summary').expect(401);
  });
});

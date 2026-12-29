import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { seedDemo } from '../src/databases/seeds/seed-demo';

/**
 * PLB-11·PLB-64 데모 시드 — 한 번으로 MVP1·MVP2 화면을 모두 데모할 수 있고, 다시 실행해도 중복되지 않는다.
 */
describe('데모 시드 (e2e)', () => {
  let ctx: TestContext;
  let admin: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource, { mvp2: true });
    admin = await login(ctx, DEMO.admin);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const count = async (table: string) =>
    Number((await ctx.dataSource.query<{ n: string }[]>(`SELECT COUNT(*) AS n FROM \`${table}\``))[0].n);

  it('다시 실행해도 아무것도 새로 넣지 않는다', async () => {
    const before = await Promise.all(
      ['staff', 'customer', 'membership_product', 'class_session', 'consultation', 'member'].map(count)
    );

    const result = await seedDemo(ctx.dataSource);

    expect(result).toEqual({
      staffs: 0,
      instructors: 0,
      customers: 0,
      mvp2: { products: 0, sessions: 0, consultations: 0, members: 0 },
    });
    expect(
      await Promise.all(
        ['staff', 'customer', 'membership_product', 'class_session', 'consultation', 'member'].map(count)
      )
    ).toEqual(before);
  });

  it('상담 보드에 모든 단계의 카드가 있고, 신청 단계 24시간 초과 카드도 있다', async () => {
    const res = await ctx.http().get('/admins/consultations/board').set(bearer(admin)).expect(200);
    const cards = res.body.data.consultations as { stage: string; hoursInStage: number; channel: string }[];

    expect(new Set(cards.map((c) => c.stage))).toEqual(
      new Set(['applied', 'contacted', 'trial_scheduled', 'trial_done', 'enrolled', 'dropped'])
    );
    expect(cards.some((c) => c.stage === 'applied' && c.hoursInStage >= 24)).toBe(true);
    expect(cards.some((c) => c.channel === 'web')).toBe(true);
  });

  it('회원권이 사용 중·소진·만료 상태로 하나 이상씩 있다', async () => {
    for (const status of ['active', 'exhausted', 'expired']) {
      const res = await ctx.http().get(`/admins/members/search?status=${status}`).set(bearer(admin)).expect(200);
      expect(res.body.data.total).toBeGreaterThan(0);
    }
  });

  it('이번 주 시간표가 있고 판매 중지 상품도 있다', async () => {
    const today = new Date();
    const from = new Date(today.getTime() - ((today.getDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
    const to = new Date(new Date(from).getTime() + 6 * 86400000).toISOString().slice(0, 10);
    const sessions = await ctx
      .http()
      .get(`/admins/class-sessions?from=${from}&to=${to}`)
      .set(bearer(admin))
      .expect(200);
    const stopped = await ctx.http().get('/admins/membership-products?status=stopped').set(bearer(admin)).expect(200);

    expect(sessions.body.data.sessions.length).toBeGreaterThan(10);
    expect(stopped.body.data.total).toBe(1);
  });
});

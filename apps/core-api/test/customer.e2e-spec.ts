import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';

/**
 * PLB-35 고객 목록·상세 (관리자 전용, 조회만)
 */
describe('고객 조회 (e2e)', () => {
  let ctx: TestContext;
  let admin: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
    admin = await login(ctx, DEMO.admin);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  interface CustomerItem {
    id: number;
    name: string;
    phoneNumberMasked: string | null;
  }
  const search = (query: Record<string, string | number>) =>
    ctx.http().get('/admins/customers/search').query(query).set(bearer(admin)).expect(200);

  it('휴대폰 번호 뒷자리 4자리로 검색하면 해당 고객이 나온다', async () => {
    const res = await search({ keyword: '5678' });

    expect(res.body.data.customers.map((c: CustomerItem) => [c.name, c.phoneNumberMasked])).toEqual([
      ['김하나', '010-****-5678'],
    ]);
  });

  it('이름 일부로 검색한다', async () => {
    const res = await search({ keyword: '하나' });

    expect(res.body.data.customers.map((c: CustomerItem) => c.name)).toContain('김하나');
  });

  it('목록 응답에는 전체 휴대폰 번호가 없다 (가운데를 가린다)', async () => {
    const res = await search({ limit: 100 });

    expect(res.body.data.total).toBe(36);
    expect(JSON.stringify(res.body)).not.toMatch(/010-\d{4}-\d{4}/);
    expect(res.body.data.customers.some((c: CustomerItem) => c.phoneNumberMasked === null)).toBe(true);
  });

  it('이번 주 가입 고객만 거른다', async () => {
    const res = await search({ joined: 'thisWeek', limit: 100 });

    expect(res.body.data.total).toBe(6);
  });

  it('정렬 필드는 이름·가입일·개인정보 동의일만 허용한다', async () => {
    const res = await search({ sort: 'name', order: 'ASC', limit: 100 });
    const names = res.body.data.customers.map((c: CustomerItem) => c.name);

    expect(names).toEqual([...names].sort((a: string, b: string) => a.localeCompare(b)));
    await ctx.http().get('/admins/customers/search?sort=phoneNumber&order=ASC').set(bearer(admin)).expect(400);
  });

  it('상세는 가린 번호와 카카오 연결 여부를, 번호 보기는 전체 번호를 준다', async () => {
    const [first] = (await search({ keyword: '5678' })).body.data.customers as CustomerItem[];

    const detail = await ctx.http().get(`/admins/customers/${first.id}`).set(bearer(admin)).expect(200);
    const phone = await ctx.http().get(`/admins/customers/${first.id}/phone`).set(bearer(admin)).expect(200);

    expect(detail.body.data).toMatchObject({ phoneNumberMasked: '010-****-5678', kakaoLinked: true });
    expect(phone.body.data.phoneNumber).toBe('010-1234-5678');
  });

  it('데모 데이터 기준 검색 응답이 1초 이내다', async () => {
    const startedAt = performance.now();
    await search({ keyword: '1234' });

    expect(performance.now() - startedAt).toBeLessThan(1000);
  });

  it('없는 고객은 404', async () => {
    await ctx.http().get('/admins/customers/99999').set(bearer(admin)).expect(404);
  });
});

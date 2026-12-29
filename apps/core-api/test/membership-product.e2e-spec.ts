import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';

/**
 * PLB-55 회원권 상품 API
 */
describe('회원권 상품 (e2e)', () => {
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

  const product = (overrides: Record<string, unknown> = {}) => ({
    name: '그룹 10회 / 3개월',
    classType: 'group',
    totalCount: 10,
    validDays: 90,
    price: 300000,
    ...overrides,
  });
  const create = (body: object) => ctx.http().post('/admins/membership-products').set(bearer(admin)).send(body);
  const list = (query: Record<string, string> = {}) =>
    ctx.http().get('/admins/membership-products').query(query).set(bearer(admin)).expect(200);

  it('상품을 만들면 판매 중으로 등록된다', async () => {
    const res = await create(product()).expect(201);

    expect(res.body.data).toMatchObject({ name: '그룹 10회 / 3개월', classType: 'group', status: 'on_sale' });
  });

  it('횟수·유효기간은 1 이상, 가격은 0 이상만 허용한다', async () => {
    await create(product({ totalCount: 0 })).expect(400);
    await create(product({ validDays: 0 })).expect(400);
    await create(product({ price: -1 })).expect(400);
    await create(product({ classType: 'yoga' })).expect(400);
    await create(product({ name: '체험 1회', totalCount: 1, validDays: 7, price: 0 })).expect(201);
  });

  it('판매 중지한 상품은 판매 중 목록에서 빠지고, 다시 판매할 수 있다', async () => {
    const { body } = await create(product({ name: '중지할 상품' })).expect(201);
    const id = body.data.id as number;

    await ctx.http().put(`/admins/membership-products/${id}/stop`).set(bearer(admin)).expect(200);

    const onSale = await list({ status: 'on_sale' });
    const stopped = await list({ status: 'stopped' });
    expect(onSale.body.data.products.map((p: { id: number }) => p.id)).not.toContain(id);
    expect(stopped.body.data.products.map((p: { id: number }) => p.id)).toContain(id);

    const again = await ctx.http().put(`/admins/membership-products/${id}/stop`).set(bearer(admin)).expect(400);
    expect(again.body.data.code).toBe('MEMBERSHIP_PRODUCT_ALREADY_STOPPED');

    await ctx.http().put(`/admins/membership-products/${id}/resume`).set(bearer(admin)).expect(200);
    expect((await list({ status: 'on_sale' })).body.data.products.map((p: { id: number }) => p.id)).toContain(id);
  });

  it('정렬 필드·방향으로 정렬한다', async () => {
    const res = await list({ sort: 'price', order: 'ASC', limit: '100' });
    const prices = res.body.data.products.map((p: { price: number }) => p.price);

    expect(prices).toEqual([...prices].sort((a: number, b: number) => a - b));
  });

  it('없는 상품은 404', async () => {
    await ctx.http().put('/admins/membership-products/99999/stop').set(bearer(admin)).expect(404);
  });
});

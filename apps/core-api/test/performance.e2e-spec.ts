import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Instructor } from '../src/modules/instructor/domain/instructor.entity';
import { Staff } from '../src/modules/staff/domain/staff.entity';

/**
 * PLB-63 성능 기준 — 회원 1,000명, 수업 일정 한 달 300개에서 목록·시간표가 1초 안에 뜬다.
 */
describe('성능 기준 (e2e)', () => {
  let ctx: TestContext;
  let admin: string;
  const LIMIT_MS = 1000;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
    admin = await login(ctx, DEMO.admin);

    const adminId = (await ctx.dataSource.getRepository(Staff).findOneByOrFail({ email: DEMO.admin.email })).id;
    const instructors = await ctx.dataSource.getRepository(Instructor).find();

    // 회원권 상품 1개
    await ctx.dataSource.query(
      "INSERT INTO membership_product (name, classType, totalCount, validDays, price, status) VALUES ('그룹 10회', 'group', 10, 90, 300000, 'on_sale')"
    );
    const [{ id: productId }] = await ctx.dataSource.query<{ id: number }[]>(
      'SELECT id FROM membership_product LIMIT 1'
    );

    // 회원 1,000명 + 회원권 1,000개
    const members = Array.from({ length: 1000 }, (_, i) => [
      `회원${i}`,
      `010-${String(1000 + (i % 9000)).padStart(4, '0')}-${String(i).padStart(4, '0')}`,
      '2026-10-01',
    ]);
    await ctx.dataSource.query(
      `INSERT INTO member (name, phoneNumber, registeredOn) VALUES ${members.map(() => '(?, ?, ?)').join(',')}`,
      members.flat()
    );
    const memberRows = await ctx.dataSource.query<{ id: number }[]>('SELECT id FROM member');
    const memberships = memberRows.map(({ id }, i) => [
      id,
      productId,
      '그룹 10회',
      'group',
      10,
      i % 11,
      '2026-10-01',
      i % 3 ? '2027-01-01' : '2026-11-01',
      300000,
      adminId,
    ]);
    await ctx.dataSource.query(
      `INSERT INTO membership (memberId, productId, productName, classType, totalCount, remainingCount, startedOn, expiredOn, paidAmount, issuedById) VALUES ${memberships
        .map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .join(',')}`,
      memberships.flat()
    );

    // 한 달(2027-03) 수업 일정 300개 — 강사들에게 겹치지 않게 나눠 배정
    const sessions: unknown[][] = [];
    for (let i = 0; i < 300; i++) {
      const day = (i % 30) + 1;
      const slot = Math.floor(i / 30);
      const instructor = instructors[slot % instructors.length];
      const hour = String(7 + slot).padStart(2, '0');
      const date = `2027-03-${String(day).padStart(2, '0')}`;
      sessions.push(['group', `수업${i}`, instructor.id, `${date} ${hour}:00:00`, `${date} ${hour}:50:00`, 6, adminId]);
    }
    await ctx.dataSource.query(
      `INSERT INTO class_session (classType, title, instructorId, startedOn, endedOn, capacity, createdById) VALUES ${sessions
        .map(() => '(?, ?, ?, ?, ?, ?, ?)')
        .join(',')}`,
      sessions.flat()
    );
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const timed = async (path: string) => {
    const startedAt = performance.now();
    const res = await ctx.http().get(path).set(bearer(admin)).expect(200);
    return { ms: performance.now() - startedAt, body: res.body };
  };

  it('회원 1,000명에서 회원 목록(정렬·필터·검색)이 1초 안에 뜬다', async () => {
    const list = await timed('/admins/members/search?page=1&limit=20&sort=expiredOn&order=ASC');
    const filtered = await timed('/admins/members/search?page=3&limit=20&status=exhausted');
    const searched = await timed('/admins/members/search?keyword=0999');

    expect(list.body.data.total).toBe(1000);
    expect(filtered.body.data.total).toBeGreaterThan(0);
    expect(searched.body.data.members.length).toBeGreaterThan(0);
    for (const { ms } of [list, filtered, searched]) expect(ms).toBeLessThan(LIMIT_MS);
  });

  it('수업 일정 한 달 300개에서 주간·월간 시간표가 1초 안에 뜬다', async () => {
    const week = await timed('/admins/class-sessions?from=2027-03-01&to=2027-03-07');
    const month = await timed('/admins/class-sessions?from=2027-03-01&to=2027-03-31');

    expect(month.body.data.sessions).toHaveLength(300);
    expect(week.ms).toBeLessThan(LIMIT_MS);
    expect(month.ms).toBeLessThan(LIMIT_MS);
  });
});

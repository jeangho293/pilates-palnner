import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Staff } from '../src/modules/staff/domain/staff.entity';

/**
 * PLB-38 내 이름·비밀번호 변경 (관리자·강사 공통)
 */
describe('내 정보 (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const findStaff = (email: string) => ctx.dataSource.getRepository(Staff).findOneByOrFail({ email });

  it('관리자·강사 모두 자기 이름을 바꾼다', async () => {
    for (const account of [DEMO.admin, DEMO.instructor]) {
      const token = await login(ctx, account);

      await ctx.http().put('/admins/staffs/me/name').set(bearer(token)).send({ name: '바뀐 이름' }).expect(200);

      expect((await findStaff(account.email)).name).toBe('바뀐 이름');
    }
  });

  it('이메일·역할은 이 API로 바꿀 수 없다 (요청에 있어도 무시)', async () => {
    const token = await login(ctx, DEMO.instructor);

    await ctx
      .http()
      .put('/admins/staffs/me/name')
      .set(bearer(token))
      .send({ name: '이름만', email: 'hacked@pilates.dev', role: 'admin' })
      .expect(200);

    expect(await findStaff(DEMO.instructor.email)).toMatchObject({ name: '이름만', role: 'instructor' });
  });

  it('현재 비밀번호가 틀리면 400 INVALID_CURRENT_PASSWORD (로그아웃되는 401이 아니다)', async () => {
    const token = await login(ctx, DEMO.instructor);

    const res = await ctx
      .http()
      .put('/admins/staffs/me/password')
      .set(bearer(token))
      .send({ currentPassword: 'wrong-password', newPassword: 'newpass1234', confirmNewPassword: 'newpass1234' })
      .expect(400);

    expect(res.body.data.code).toBe('INVALID_CURRENT_PASSWORD');
  });

  it('새 비밀번호 확인이 다르면 400 NOT_MATCHED_NEW_PASSWORD', async () => {
    const token = await login(ctx, DEMO.instructor);

    const res = await ctx
      .http()
      .put('/admins/staffs/me/password')
      .set(bearer(token))
      .send({
        currentPassword: DEMO.instructor.password,
        newPassword: 'newpass1234',
        confirmNewPassword: 'different1234',
      })
      .expect(400);

    expect(res.body.data.code).toBe('NOT_MATCHED_NEW_PASSWORD');
  });

  it('변경 후에는 새 비밀번호로만 로그인된다 (시나리오 9)', async () => {
    const token = await login(ctx, DEMO.instructor);

    await ctx
      .http()
      .put('/admins/staffs/me/password')
      .set(bearer(token))
      .send({
        currentPassword: DEMO.instructor.password,
        newPassword: 'newpass1234',
        confirmNewPassword: 'newpass1234',
      })
      .expect(200);

    await ctx.http().post('/admins/auth/login').send(DEMO.instructor).expect(401);
    await login(ctx, { email: DEMO.instructor.email, password: 'newpass1234' });
  });
});

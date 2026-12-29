import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Staff, StaffStatus } from '../src/modules/staff/domain/staff.entity';
import { Instructor } from '../src/modules/instructor/domain/instructor.entity';
import { InstructorRepository } from '../src/modules/instructor/infrastructure/instructor.entity';

/**
 * PLB-24 직원 목록·상세, PLB-25 직원 생성, PLB-26 이름 수정·퇴사·복귀·비밀번호 재설정
 */
describe('직원 관리 (e2e)', () => {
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

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const staffRepo = () => ctx.dataSource.getRepository(Staff);
  const idOf = async (email: string) => (await staffRepo().findOneByOrFail({ email })).id;
  const search = (query: Record<string, string | number>) =>
    ctx.http().get('/admins/staffs/search').query(query).set(bearer(admin)).expect(200);

  describe('목록·상세 (PLB-24)', () => {
    it('이름·이메일 일부로 검색한다', async () => {
      const byName = await search({ keyword: '수진' });
      const byEmail = await search({ keyword: 'manager@' });

      expect(byName.body.data.staffs.map((s: Staff) => s.email)).toEqual(['sujin@pilates.dev']);
      expect(byEmail.body.data.staffs.map((s: Staff) => s.email)).toEqual(['manager@pilates.dev']);
    });

    it('상태로 거르고, 여러 상태를 함께 거를 수 있다', async () => {
      const ready = await search({ statuses: 'ready' });
      const readyOrExited = await ctx
        .http()
        .get('/admins/staffs/search?statuses=ready&statuses=exited')
        .set(bearer(admin))
        .expect(200);

      expect(ready.body.data.staffs.map((s: Staff) => s.status)).toEqual(['ready']);
      expect(readyOrExited.body.data.total).toBe(2);
    });

    it('정렬 필드·방향을 받아 정렬하고, 페이지로 나눈다', async () => {
      const asc = await search({ sort: 'name', order: 'ASC', page: 1, limit: 100 });
      const desc = await search({ sort: 'name', order: 'DESC', page: 1, limit: 100 });
      const page2 = await search({ sort: 'name', order: 'ASC', page: 2, limit: 3 });

      const names = asc.body.data.staffs.map((s: Staff) => s.name);
      expect(names).toEqual([...names].sort((a: string, b: string) => a.localeCompare(b)));
      expect(desc.body.data.staffs.map((s: Staff) => s.name)).toEqual([...names].reverse());
      expect(page2.body.data.staffs.map((s: Staff) => s.name)).toEqual(names.slice(3, 6));
      expect(asc.body.data.total).toBe(10);
    });

    it('허용하지 않은 정렬 필드는 400', async () => {
      await ctx.http().get('/admins/staffs/search?sort=password&order=ASC').set(bearer(admin)).expect(400);
    });

    it('응답에 password가 없고, 강사면 연결된 강사 프로필 요약을 준다', async () => {
      const list = await search({ limit: 100 });
      const detail = await ctx
        .http()
        .get(`/admins/staffs/${await idOf(DEMO.instructor.email)}`)
        .set(bearer(admin))
        .expect(200);
      const adminDetail = await ctx
        .http()
        .get(`/admins/staffs/${await idOf(DEMO.admin.email)}`)
        .set(bearer(admin))
        .expect(200);

      expect(JSON.stringify(list.body)).not.toContain('password');
      expect(JSON.stringify(detail.body)).not.toContain('password');
      expect(detail.body.data.instructor).toMatchObject({ name: '이수진', isPublic: true });
      expect(adminDetail.body.data.instructor).toBeNull();
    });

    it('없는 직원은 404', async () => {
      await ctx.http().get('/admins/staffs/99999').set(bearer(admin)).expect(404);
    });
  });

  describe('생성 (PLB-25)', () => {
    const newStaff = (overrides: Record<string, string> = {}) => ({
      name: '테스트강사',
      email: 'new-instructor@pilates.dev',
      password: 'initial1234',
      role: 'instructor',
      ...overrides,
    });

    it('강사 역할로 만들면 준비 상태 직원과 비공개 강사 프로필이 1개 생긴다', async () => {
      await ctx.http().post('/admins/staffs').set(bearer(admin)).send(newStaff()).expect(201);

      const staff = await staffRepo().findOneByOrFail({ email: 'new-instructor@pilates.dev' });
      const profiles = await ctx.dataSource.getRepository(Instructor).findBy({ staffId: staff.id });
      expect(staff.status).toBe(StaffStatus.READY);
      expect(profiles).toHaveLength(1);
      expect(profiles[0]).toMatchObject({ name: '테스트강사', isPublic: false });
    });

    it('관리자 역할이면 강사 프로필을 만들지 않는다', async () => {
      await ctx
        .http()
        .post('/admins/staffs')
        .set(bearer(admin))
        .send(newStaff({ email: 'new-admin@pilates.dev', role: 'admin' }))
        .expect(201);

      const staff = await staffRepo().findOneByOrFail({ email: 'new-admin@pilates.dev' });
      expect(await ctx.dataSource.getRepository(Instructor).countBy({ staffId: staff.id })).toBe(0);
    });

    it('중복 이메일이면 409 EMAIL_TAKEN', async () => {
      const res = await ctx
        .http()
        .post('/admins/staffs')
        .set(bearer(admin))
        .send(newStaff({ email: DEMO.admin.email }))
        .expect(409);

      expect(res.body.data.code).toBe('EMAIL_TAKEN');
    });

    it('입력 검증: 이메일 형식·역할·비밀번호 8자 이상', async () => {
      await ctx
        .http()
        .post('/admins/staffs')
        .set(bearer(admin))
        .send(newStaff({ email: 'not-an-email' }))
        .expect(400);
      await ctx
        .http()
        .post('/admins/staffs')
        .set(bearer(admin))
        .send(newStaff({ email: 'a@pilates.dev', role: 'owner' }))
        .expect(400);
      await ctx
        .http()
        .post('/admins/staffs')
        .set(bearer(admin))
        .send(newStaff({ email: 'b@pilates.dev', password: 'short' }))
        .expect(400);
    });

    it('강사 프로필 생성이 실패하면 직원 계정도 만들어지지 않는다 (같은 트랜잭션)', async () => {
      jest.spyOn(InstructorRepository.prototype, 'save').mockRejectedValueOnce(new Error('강사 프로필 저장 실패'));

      await ctx
        .http()
        .post('/admins/staffs')
        .set(bearer(admin))
        .send(newStaff({ email: 'rollback@pilates.dev' }))
        .expect(500);

      expect(await staffRepo().countBy({ email: 'rollback@pilates.dev' })).toBe(0);
    });
  });

  describe('이름 수정·퇴사·복귀·비밀번호 재설정 (PLB-26)', () => {
    it('이름을 바꾼다 (공백 제거, 2자 이상)', async () => {
      const id = await idOf('manager@pilates.dev');

      await ctx.http().put(`/admins/staffs/${id}/name`).set(bearer(admin)).send({ name: '  박부원장 ' }).expect(200);
      await ctx.http().put(`/admins/staffs/${id}/name`).set(bearer(admin)).send({ name: '박' }).expect(400);

      expect((await staffRepo().findOneByOrFail({ id })).name).toBe('박부원장');
    });

    it('퇴사 처리하면 로그인할 수 없고, 기존 로그인도 끊기고, 강사 프로필이 비공개가 된다', async () => {
      const instructorToken = await login(ctx, DEMO.instructor);
      const id = await idOf(DEMO.instructor.email);

      await ctx.http().put(`/admins/staffs/${id}/exit`).set(bearer(admin)).expect(200);

      const staff = await staffRepo().findOneByOrFail({ id });
      const profile = await ctx.dataSource.getRepository(Instructor).findOneByOrFail({ staffId: id });
      expect(staff.status).toBe(StaffStatus.EXITED);
      expect(staff.exitedOn).toEqual(expect.any(String));
      expect(profile.isPublic).toBe(false);
      await ctx.http().get('/admins/auth/me').set(bearer(instructorToken)).expect(401);
      const res = await ctx.http().post('/admins/auth/login').send(DEMO.instructor).expect(403);
      expect(res.body.data.code).toBe('ACCOUNT_EXITED');
    });

    it('이미 퇴사한 직원·자기 자신은 퇴사 처리할 수 없다', async () => {
      const already = await ctx
        .http()
        .put(`/admins/staffs/${await idOf(DEMO.instructor.email)}/exit`)
        .set(bearer(admin))
        .expect(400);
      const self = await ctx
        .http()
        .put(`/admins/staffs/${await idOf(DEMO.admin.email)}/exit`)
        .set(bearer(admin))
        .expect(400);

      expect(already.body.data.code).toBe('STAFF_ALREADY_EXITED');
      expect(self.body.data.code).toBe('CANNOT_EXIT_SELF');
    });

    it('복귀 처리하면 다시 로그인할 수 있고, 강사 프로필 공개는 따로 켠다', async () => {
      const id = await idOf(DEMO.instructor.email);

      await ctx.http().put(`/admins/staffs/${id}/reinstate`).set(bearer(admin)).expect(200);

      const staff = await staffRepo().findOneByOrFail({ id });
      expect(staff.status).toBe(StaffStatus.ACTIVE);
      expect(staff.exitedOn).toBeNull();
      expect((await ctx.dataSource.getRepository(Instructor).findOneByOrFail({ staffId: id })).isPublic).toBe(false);
      await login(ctx, DEMO.instructor);
    });

    it('퇴사 상태가 아니면 복귀 처리는 400 STAFF_NOT_EXITED', async () => {
      const res = await ctx
        .http()
        .put(`/admins/staffs/${await idOf(DEMO.admin.email)}/reinstate`)
        .set(bearer(admin))
        .expect(400);

      expect(res.body.data.code).toBe('STAFF_NOT_EXITED');
    });

    it('비밀번호를 재설정하면 새 비밀번호로만 로그인된다', async () => {
      const id = await idOf(DEMO.otherInstructor.email);

      await ctx.http().put(`/admins/staffs/${id}/password`).set(bearer(admin)).send({ password: 'short' }).expect(400);
      await ctx
        .http()
        .put(`/admins/staffs/${id}/password`)
        .set(bearer(admin))
        .send({ password: 'reset-pass-1234' })
        .expect(200);

      await ctx.http().post('/admins/auth/login').send(DEMO.otherInstructor).expect(401);
      await login(ctx, { email: DEMO.otherInstructor.email, password: 'reset-pass-1234' });
    });
  });
});

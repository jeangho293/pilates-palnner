import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Staff } from '../src/modules/staff/domain/staff.entity';
import { Instructor } from '../src/modules/instructor/domain/instructor.entity';

/**
 * PLB-29 강사 프로필 목록·수정·공개 전환, PLB-33 내 강사 프로필, PLB-30 강사 사진 업로드
 */
describe('강사 프로필 (e2e)', () => {
  let ctx: TestContext;
  let admin: string;
  let instructor: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
    admin = await login(ctx, DEMO.admin);
    instructor = await login(ctx, DEMO.instructor);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const repo = () => ctx.dataSource.getRepository(Instructor);
  const profileOf = async (email: string) => {
    const staff = await ctx.dataSource.getRepository(Staff).findOneByOrFail({ email });
    return repo().findOneByOrFail({ staffId: staff.id });
  };
  const profileBody = (overrides: Record<string, unknown> = {}) => ({
    name: '새 표시 이름',
    career: '- 경력',
    specialties: ['재활', ' 재활 ', '체형 교정', ''],
    introduction: '소개',
    ...overrides,
  });

  describe('목록·수정·공개 전환 (PLB-29)', () => {
    it('공개 여부로 거르고, 연결된 직원 이메일을 함께 준다', async () => {
      const res = await ctx
        .http()
        .get('/admins/instructors/search?isPublic=true&limit=100')
        .set(bearer(admin))
        .expect(200);

      expect(res.body.data.instructors.every((i: Instructor) => i.isPublic)).toBe(true);
      expect(res.body.data.instructors[0].staff.email).toEqual(expect.stringContaining('@pilates.dev'));
    });

    it('정렬 필드·방향을 받아 정렬한다', async () => {
      const asc = await ctx
        .http()
        .get('/admins/instructors/search?sort=createdAt&order=ASC&limit=100')
        .set(bearer(admin))
        .expect(200);
      const desc = await ctx
        .http()
        .get('/admins/instructors/search?sort=createdAt&order=DESC&limit=100')
        .set(bearer(admin))
        .expect(200);

      const ids = asc.body.data.instructors.map((i: Instructor) => i.id);
      expect(desc.body.data.instructors.map((i: Instructor) => i.id)).toEqual([...ids].reverse());
    });

    it('공개를 켜면 true, 끄면 false로 저장된다', async () => {
      const { id } = await profileOf('jimin@pilates.dev');

      await ctx.http().put(`/admins/instructors/${id}/public`).set(bearer(admin)).send({ isPublic: true }).expect(200);
      expect((await repo().findOneByOrFail({ id })).isPublic).toBe(true);

      await ctx.http().put(`/admins/instructors/${id}/public`).set(bearer(admin)).send({ isPublic: false }).expect(200);
      expect((await repo().findOneByOrFail({ id })).isPublic).toBe(false);
    });

    it('퇴사한 직원의 프로필은 공개할 수 없다 (409 INSTRUCTOR_STAFF_EXITED)', async () => {
      const { id } = await profileOf(DEMO.exited.email);

      const toggle = await ctx
        .http()
        .put(`/admins/instructors/${id}/public`)
        .set(bearer(admin))
        .send({ isPublic: true })
        .expect(409);
      const update = await ctx
        .http()
        .put(`/admins/instructors/${id}`)
        .set(bearer(admin))
        .send(profileBody({ isPublic: true }))
        .expect(409);

      expect(toggle.body.data.code).toBe('INSTRUCTOR_STAFF_EXITED');
      expect(update.body.data.code).toBe('INSTRUCTOR_STAFF_EXITED');
    });

    it('상세를 보고 소개 내용을 수정한다 (전문 분야는 공백·중복 정리)', async () => {
      const { id } = await profileOf('yuna@pilates.dev');

      const detail = await ctx.http().get(`/admins/instructors/${id}`).set(bearer(admin)).expect(200);
      expect(detail.body.data.staff.email).toBe('yuna@pilates.dev');

      await ctx.http().put(`/admins/instructors/${id}`).set(bearer(admin)).send(profileBody()).expect(200);

      expect(await repo().findOneByOrFail({ id })).toMatchObject({
        name: '새 표시 이름',
        specialties: ['재활', '체형 교정'],
      });
    });

    it('표시 이름은 필수, 전문 분야는 10개까지', async () => {
      const { id } = await profileOf('yuna@pilates.dev');

      await ctx
        .http()
        .put(`/admins/instructors/${id}`)
        .set(bearer(admin))
        .send(profileBody({ name: '  ' }))
        .expect(400);
      await ctx
        .http()
        .put(`/admins/instructors/${id}`)
        .set(bearer(admin))
        .send(profileBody({ specialties: Array.from({ length: 11 }, (_, i) => `분야${i}`) }))
        .expect(400);
    });
  });

  describe('내 강사 프로필 (PLB-33)', () => {
    it('강사는 자기 프로필만 조회·수정한다', async () => {
      const mine = await ctx.http().get('/admins/instructors/me').set(bearer(instructor)).expect(200);
      expect(mine.body.data.staff.email).toBe(DEMO.instructor.email);

      await ctx
        .http()
        .put('/admins/instructors/me')
        .set(bearer(instructor))
        .send(profileBody({ name: '수진 강사' }))
        .expect(200);

      expect((await profileOf(DEMO.instructor.email)).name).toBe('수진 강사');
      expect((await profileOf('yuna@pilates.dev')).name).toBe('새 표시 이름');
    });

    it('강사는 공개 여부를 바꿀 수 없다 (요청에 있어도 무시)', async () => {
      const before = (await profileOf(DEMO.instructor.email)).isPublic;

      await ctx
        .http()
        .put('/admins/instructors/me')
        .set(bearer(instructor))
        .send(profileBody({ isPublic: !before }))
        .expect(200);

      expect((await profileOf(DEMO.instructor.email)).isPublic).toBe(before);
    });

    it('강사가 다른 강사 프로필을 수정하거나 공개를 바꾸면 403', async () => {
      const { id } = await profileOf('yuna@pilates.dev');

      await ctx.http().put(`/admins/instructors/${id}`).set(bearer(instructor)).send(profileBody()).expect(403);
      await ctx
        .http()
        .put(`/admins/instructors/${id}/public`)
        .set(bearer(instructor))
        .send({ isPublic: false })
        .expect(403);
    });

    it('관리자(강사 프로필 없음)가 내 강사 프로필을 부르면 403', async () => {
      await ctx.http().get('/admins/instructors/me').set(bearer(admin)).expect(403);
    });
  });

  describe('사진 업로드 (PLB-30)', () => {
    // 1x1 PNG
    const PNG = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );

    it('사진을 올리면 주소가 저장되고, 그 주소로 이미지를 볼 수 있고, 지우면 비워진다', async () => {
      const upload = await ctx
        .http()
        .post('/admins/instructors/me/photo')
        .set(bearer(instructor))
        .attach('file', PNG, 'photo.png')
        .expect(201);
      const url = upload.body.data.profileImageUrl as string;

      expect(url).toMatch(/^\/uploads\/instructors\/.+\.png$/);
      expect((await profileOf(DEMO.instructor.email)).profileImageUrl).toBe(url);

      await ctx.http().delete('/admins/instructors/me/photo').set(bearer(instructor)).expect(200);
      expect((await profileOf(DEMO.instructor.email)).profileImageUrl).toBeNull();
    });

    it('이미지가 아니거나 5MB를 넘으면 거부한다', async () => {
      const notImage = await ctx
        .http()
        .post('/admins/instructors/me/photo')
        .set(bearer(instructor))
        .attach('file', Buffer.from('this is not an image at all'), 'fake.png')
        .expect(400);
      const tooLarge = await ctx
        .http()
        .post('/admins/instructors/me/photo')
        .set(bearer(instructor))
        .attach('file', Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]), 'big.png')
        .expect(400);

      expect(notImage.body.data.code).toBe('PHOTO_INVALID_TYPE');
      expect(tooLarge.body.data.code).toBe('PHOTO_TOO_LARGE');
    });

    it('강사가 다른 강사의 사진을 바꾸려 하면 403', async () => {
      const { id } = await profileOf('yuna@pilates.dev');

      await ctx
        .http()
        .post(`/admins/instructors/${id}/photo`)
        .set(bearer(instructor))
        .attach('file', PNG, 'photo.png')
        .expect(403);
    });
  });
});

import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';

/**
 * PLB-23 권한 경계 — 강사 계정으로 관리자 기능 접근 성공 0건.
 * 관리자 전용 API가 늘면 ADMIN_ONLY에 한 줄씩 추가한다.
 */
type Method = 'get' | 'post' | 'put' | 'delete';
interface Endpoint {
  method: Method;
  path: string;
  body?: object;
}

const ADMIN_ONLY: Endpoint[] = [
  // 직원 관리
  { method: 'get', path: '/admins/staffs/search' },
  { method: 'get', path: '/admins/staffs/1' },
  {
    method: 'post',
    path: '/admins/staffs',
    body: { name: '침입', email: 'x@pilates.dev', password: 'password1', role: 'admin' },
  },
  { method: 'put', path: '/admins/staffs/1/name', body: { name: '침입자' } },
  { method: 'put', path: '/admins/staffs/1/exit' },
  { method: 'put', path: '/admins/staffs/1/reinstate' },
  { method: 'put', path: '/admins/staffs/1/password', body: { password: 'password1' } },
  // 강사 프로필 관리 (다른 강사 프로필 포함)
  { method: 'get', path: '/admins/instructors/search' },
  { method: 'get', path: '/admins/instructors/2' },
  {
    method: 'put',
    path: '/admins/instructors/2',
    body: { name: '침입', career: '', specialties: [], introduction: '' },
  },
  { method: 'put', path: '/admins/instructors/2/public', body: { isPublic: true } },
  { method: 'post', path: '/admins/instructors/2/photo' },
  { method: 'delete', path: '/admins/instructors/2/photo' },
  // 고객 조회
  { method: 'get', path: '/admins/customers/search' },
  { method: 'get', path: '/admins/customers/1' },
  { method: 'get', path: '/admins/customers/1/phone' },
  // 회원권 상품 (MVP2)
  { method: 'get', path: '/admins/membership-products' },
  {
    method: 'post',
    path: '/admins/membership-products',
    body: { name: '침입', classType: 'group', totalCount: 1, validDays: 1, price: 0 },
  },
  { method: 'put', path: '/admins/membership-products/1/stop' },
  { method: 'put', path: '/admins/membership-products/1/resume' },
  // 시간표 변경 (MVP2) — 조회는 강사도 자기 수업만 가능
  {
    method: 'post',
    path: '/admins/class-sessions',
    body: {
      classType: 'group',
      title: '침입',
      instructorId: 1,
      date: '2027-01-05',
      startTime: '10:00',
      endTime: '11:00',
      capacity: 1,
    },
  },
  { method: 'put', path: '/admins/class-sessions/1/instructor', body: { instructorId: 1 } },
  { method: 'put', path: '/admins/class-sessions/1/cancel', body: { reason: '침입' } },
  // 상담 CRM (MVP2)
  { method: 'get', path: '/admins/consultations/board' },
  { method: 'get', path: '/admins/consultations/1' },
  {
    method: 'post',
    path: '/admins/consultations',
    body: { name: '침입', phoneNumber: '010-0000-0000', desiredClassType: 'group', leadSource: 'other' },
  },
  { method: 'put', path: '/admins/consultations/1/stage', body: { stage: 'contacted' } },
  { method: 'put', path: '/admins/consultations/1/assignee', body: { assigneeId: null } },
  { method: 'put', path: '/admins/consultations/1/trial-session', body: { trialSessionId: 1 } },
  { method: 'post', path: '/admins/consultations/1/notes', body: { content: '침입' } },
  // 회원·회원권 (MVP2)
  { method: 'get', path: '/admins/members/search' },
  { method: 'get', path: '/admins/members/1' },
  { method: 'put', path: '/admins/members/1/memo', body: { memo: '침입' } },
  { method: 'put', path: '/admins/memberships/1/adjust', body: { delta: 1, reason: '침입' } },
  // 백오피스 MVP3
  { method: 'post', path: '/admins/class-sessions/1/reservations', body: { memberId: 1 } },
  { method: 'get', path: '/admins/members/1/available-memberships?classSessionId=1' },
  { method: 'put', path: '/admins/reservations/1/cancel', body: {} },
  { method: 'post', path: '/admins/memberships/1/holdings', body: { startedOn: '2027-01-01', days: 3 } },
  { method: 'put', path: '/admins/membership-holdings/1/release' },
  { method: 'get', path: '/admins/payments/search' },
  { method: 'get', path: '/admins/payments/1' },
  { method: 'post', path: '/admins/payments/1/refund', body: { reason: '침입' } },
  { method: 'get', path: '/admins/settings' },
  { method: 'put', path: '/admins/settings', body: { cancelDeadlineHours: 1 } },
  { method: 'get', path: '/admins/attendance-qr' },
];

/** 로그인만 하면 되는(관리자·강사 공통) API — 로그인하지 않으면 401인지만 확인한다 */
const SIGNED_IN: Endpoint[] = [
  { method: 'get', path: '/admins/auth/me' },
  { method: 'get', path: '/admins/home/summary' },
  { method: 'put', path: '/admins/staffs/me/name', body: { name: '이름' } },
  {
    method: 'put',
    path: '/admins/staffs/me/password',
    body: { currentPassword: 'a', newPassword: 'password1', confirmNewPassword: 'password1' },
  },
  { method: 'get', path: '/admins/instructors/me' },
  {
    method: 'put',
    path: '/admins/instructors/me',
    body: { name: '이름', career: '', specialties: [], introduction: '' },
  },
  { method: 'post', path: '/admins/instructors/me/photo' },
  { method: 'delete', path: '/admins/instructors/me/photo' },
  { method: 'get', path: '/admins/class-sessions?from=2027-01-04&to=2027-01-10' },
  { method: 'get', path: '/admins/class-sessions/1' },
  { method: 'get', path: '/admins/class-sessions/1/roster' },
  { method: 'put', path: '/admins/reservations/1/attendance', body: { status: 'attended' } },
];

describe('권한 경계 (e2e)', () => {
  let ctx: TestContext;
  let instructor: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
    instructor = await login(ctx, DEMO.instructor);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const call = ({ method, path, body }: Endpoint, token?: string) => {
    const req = ctx.http()[method](path);
    if (token) req.set(bearer(token));
    return body ? req.send(body) : req;
  };

  it.each(ADMIN_ONLY.map((endpoint) => [`${endpoint.method.toUpperCase()} ${endpoint.path}`, endpoint] as const))(
    '강사 토큰으로 %s → 403',
    async (_, endpoint) => {
      const res = await call(endpoint, instructor);

      expect(res.status).toBe(403);
      expect(res.body.data.code).toBe('FORBIDDEN');
    }
  );

  it.each(
    [...ADMIN_ONLY, ...SIGNED_IN].map(
      (endpoint) => [`${endpoint.method.toUpperCase()} ${endpoint.path}`, endpoint] as const
    )
  )('로그인하지 않고 %s → 401', async (_, endpoint) => {
    const res = await call(endpoint);

    expect(res.status).toBe(401);
  });

  it('강사가 관리자 API를 호출해도 데이터가 바뀌지 않는다', async () => {
    const admin = await login(ctx, DEMO.admin);
    const before = await ctx.http().get('/admins/staffs/1').set(bearer(admin)).expect(200);

    await call({ method: 'put', path: '/admins/staffs/1/name', body: { name: '침입자' } }, instructor);

    const after = await ctx.http().get('/admins/staffs/1').set(bearer(admin)).expect(200);
    expect(after.body.data.name).toBe(before.body.data.name);
  });
});

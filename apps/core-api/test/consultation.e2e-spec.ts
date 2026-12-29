import { bearer, createTestApp, DEMO, login, resetData, TestContext } from './utils/app';
import { Instructor } from '../src/modules/instructor/domain/instructor.entity';
import { Staff } from '../src/modules/staff/domain/staff.entity';
import { Consultation } from '../src/modules/consultation/domain/consultation.entity';
import { MemberService } from '../src/modules/member/application/member.service';

/**
 * PLB-50·51·52 상담 CRM, PLB-57·58·59 회원 등록·회원권 관리
 */
describe('상담 CRM·회원 (e2e)', () => {
  let ctx: TestContext;
  let admin: string;
  let adminId: number;
  let sessionId: number;
  let productId: number;
  let stoppedProductId: number;

  beforeAll(async () => {
    ctx = await createTestApp();
    await resetData(ctx.dataSource);
    admin = await login(ctx, DEMO.admin);
    adminId = (await ctx.dataSource.getRepository(Staff).findOneByOrFail({ email: DEMO.admin.email })).id;
    const sujinStaff = await ctx.dataSource.getRepository(Staff).findOneByOrFail({ email: DEMO.instructor.email });
    const sujin = await ctx.dataSource.getRepository(Instructor).findOneByOrFail({ staffId: sujinStaff.id });

    const session = await ctx
      .http()
      .post('/admins/class-sessions')
      .set(bearer(admin))
      .send({
        classType: 'group',
        title: '체험 가능 수업',
        instructorId: sujin.id,
        date: '2027-06-01',
        startTime: '19:00',
        endTime: '19:50',
        capacity: 1,
      })
      .expect(201);
    sessionId = session.body.data.sessionIds[0];
    const product = await ctx
      .http()
      .post('/admins/membership-products')
      .set(bearer(admin))
      .send({ name: '그룹 10회 / 3개월', classType: 'group', totalCount: 10, validDays: 90, price: 300000 })
      .expect(201);
    productId = product.body.data.id;
    const stopped = await ctx
      .http()
      .post('/admins/membership-products')
      .set(bearer(admin))
      .send({ name: '중지 상품', classType: 'group', totalCount: 5, validDays: 30, price: 100000 })
      .expect(201);
    stoppedProductId = stopped.body.data.id;
    await ctx.http().put(`/admins/membership-products/${stoppedProductId}/stop`).set(bearer(admin)).expect(200);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const register = async (name: string, phoneNumber = '010-5555-1234') => {
    const res = await ctx
      .http()
      .post('/admins/consultations')
      .set(bearer(admin))
      .send({
        name,
        phoneNumber,
        desiredClassType: 'group',
        desiredTimeSlot: '평일 저녁',
        leadSource: 'instagram',
        assigneeId: adminId,
      })
      .expect(201);
    return res.body.data.id as number;
  };
  const move = (id: number, body: object) =>
    ctx.http().put(`/admins/consultations/${id}/stage`).set(bearer(admin)).send(body);
  const detail = async (id: number) =>
    (await ctx.http().get(`/admins/consultations/${id}`).set(bearer(admin)).expect(200)).body.data;

  describe('상담 등록·보드 (PLB-50)', () => {
    it('전화 상담을 등록하면 신청 단계 카드와 최초 이력이 생긴다', async () => {
      const id = await register('전화고객');

      const board = await ctx.http().get('/admins/consultations/board').set(bearer(admin)).expect(200);
      const card = board.body.data.consultations.find((c: { id: number }) => c.id === id);
      expect(card).toMatchObject({
        stage: 'applied',
        channel: 'phone',
        assignee: { id: adminId },
        phoneNumberMasked: '010-****-1234',
      });
      expect(card.hoursInStage).toBe(0);
      expect((await detail(id)).histories).toEqual([expect.objectContaining({ fromStage: null, toStage: 'applied' })]);
    });

    it('이름·번호로 검색하고 접수 경로로 거른다', async () => {
      await register('검색될고객', '010-7777-9999');

      const byPhone = await ctx.http().get('/admins/consultations/board?keyword=9999').set(bearer(admin)).expect(200);
      const web = await ctx.http().get('/admins/consultations/board?channel=web').set(bearer(admin)).expect(200);
      expect(byPhone.body.data.consultations.map((c: { name: string }) => c.name)).toEqual(['검색될고객']);
      expect(web.body.data.consultations).toHaveLength(0);
    });

    it('입력 검증: 휴대폰 번호 형식', async () => {
      await ctx
        .http()
        .post('/admins/consultations')
        .set(bearer(admin))
        .send({ name: '잘못', phoneNumber: '12345', desiredClassType: 'group', leadSource: 'blog' })
        .expect(400);
    });
  });

  describe('단계 이동 (PLB-51) · 등록 완료 (PLB-57)', () => {
    it('시나리오 1: 연락 완료 → 체험 배정 → 체험 완료 → 등록 완료하면 회원·회원권이 생긴다', async () => {
      const id = await register('등록고객', '010-1212-3434');

      await move(id, { stage: 'contacted' }).expect(200);
      await move(id, { stage: 'trial_scheduled', trialSessionId: sessionId }).expect(200);
      await move(id, { stage: 'trial_done' }).expect(200);
      const res = await move(id, {
        stage: 'enrolled',
        enrollment: { productId, startedOn: '2027-06-02', paidAmount: 300000 },
      }).expect(200);

      const memberId = res.body.data.memberId as number;
      const member = (await ctx.http().get(`/admins/members/${memberId}`).set(bearer(admin)).expect(200)).body.data;
      expect(member).toMatchObject({ name: '등록고객', sourceConsultationId: id });
      expect(member.memberships[0]).toMatchObject({
        productName: '그룹 10회 / 3개월',
        totalCount: 10,
        remainingCount: 10,
        startedOn: '2027-06-02',
        expiredOn: '2027-08-30',
        paidAmount: 300000,
        paymentMethod: 'onsite',
        issuedBy: { id: adminId },
      });
      const card = await detail(id);
      expect(card.stage).toBe('enrolled');
      expect(card.histories.map((h: { toStage: string }) => h.toStage)).toEqual([
        'enrolled',
        'trial_done',
        'trial_scheduled',
        'contacted',
        'applied',
      ]);
    });

    it('시나리오 2: 이탈은 사유가 필수이고 사유가 남는다', async () => {
      const id = await register('이탈고객');

      await move(id, { stage: 'dropped' }).expect(400);
      await move(id, { stage: 'dropped', dropReason: '거리가 멀다' }).expect(200);

      const card = await detail(id);
      expect(card).toMatchObject({ stage: 'dropped', dropReason: '거리가 멀다' });
      expect(card.histories[0]).toMatchObject({ toStage: 'dropped', reason: '거리가 멀다' });
      await move(id, { stage: 'contacted' }).expect(400);
    });

    it('체험 없이 연락 완료 → 등록 완료할 수 있다', async () => {
      const id = await register('바로등록');

      await move(id, { stage: 'contacted' }).expect(200);
      await move(id, {
        stage: 'enrolled',
        enrollment: { productId, startedOn: '2027-06-02', paidAmount: 280000 },
      }).expect(200);
    });

    it('허용되지 않은 전이는 400 (신청 → 체험 완료)', async () => {
      const id = await register('건너뛰기');

      const res = await move(id, { stage: 'trial_done' }).expect(400);
      expect(res.body.data.code).toBe('CONSULTATION_INVALID_STAGE');
    });

    it('정원이 찬 수업에는 체험을 배정할 수 없다', async () => {
      const id = await register('정원초과');
      await move(id, { stage: 'contacted' }).expect(200);

      const res = await move(id, { stage: 'trial_scheduled', trialSessionId: sessionId }).expect(409);
      expect(res.body.data.code).toBe('TRIAL_SESSION_UNAVAILABLE');
    });

    it('시간표의 배정 인원에 체험 배정이 반영된다', async () => {
      const res = await ctx.http().get(`/admins/class-sessions/${sessionId}`).set(bearer(admin)).expect(200);

      expect(res.body.data.bookedCount).toBe(1);
    });

    it('판매 중지 상품으로는 등록할 수 없고, 단계도 바뀌지 않는다', async () => {
      const id = await register('중지상품등록');
      await move(id, { stage: 'contacted' }).expect(200);

      const res = await move(id, {
        stage: 'enrolled',
        enrollment: { productId: stoppedProductId, startedOn: '2027-06-02', paidAmount: 1 },
      }).expect(400);

      expect(res.body.data.code).toBe('MEMBERSHIP_PRODUCT_NOT_ON_SALE');
      expect((await detail(id)).stage).toBe('contacted');
    });

    it('회원권 생성이 실패하면 상담 단계도 바뀌지 않는다 (한 트랜잭션)', async () => {
      const id = await register('롤백고객');
      await move(id, { stage: 'contacted' }).expect(200);
      jest.spyOn(MemberService.prototype, 'enroll').mockRejectedValueOnce(new Error('회원권 저장 실패'));

      await move(id, { stage: 'enrolled', enrollment: { productId, startedOn: '2027-06-02', paidAmount: 1 } }).expect(
        500
      );

      const row = await ctx.dataSource.getRepository(Consultation).findOneByOrFail({ id });
      expect(row.stage).toBe('contacted');
      expect((await detail(id)).histories).toHaveLength(2);
    });
  });

  describe('상세·담당자·메모 (PLB-52)', () => {
    it('메모를 남기면 작성 직원과 함께 최신순으로 보이고, 담당자를 바꿀 수 있다', async () => {
      const id = await register('메모고객');

      await ctx
        .http()
        .post(`/admins/consultations/${id}/notes`)
        .set(bearer(admin))
        .send({ content: '첫 통화' })
        .expect(201);
      await ctx
        .http()
        .post(`/admins/consultations/${id}/notes`)
        .set(bearer(admin))
        .send({ content: '두 번째 통화' })
        .expect(201);
      await ctx.http().post(`/admins/consultations/${id}/notes`).set(bearer(admin)).send({ content: ' ' }).expect(400);
      await ctx
        .http()
        .put(`/admins/consultations/${id}/assignee`)
        .set(bearer(admin))
        .send({ assigneeId: null })
        .expect(200);

      const card = await detail(id);
      expect(card.notes.map((n: { content: string }) => n.content)).toEqual(['두 번째 통화', '첫 통화']);
      expect(card.notes[0].author.id).toBe(adminId);
      expect(card.assignee).toBeNull();
    });
  });

  describe('회원 목록·조정 (PLB-58·59)', () => {
    it('번호 뒷자리로 회원을 찾고, 목록에는 전체 번호가 없다', async () => {
      const res = await ctx.http().get('/admins/members/search?keyword=3434').set(bearer(admin)).expect(200);

      expect(res.body.data.members.map((m: { name: string }) => m.name)).toEqual(['등록고객']);
      expect(res.body.data.members[0].currentMembership).toMatchObject({ remainingCount: 10, status: 'active' });
      expect(JSON.stringify(res.body)).not.toContain('010-1212-3434');
    });

    it('시나리오 6: 잔여 횟수 +1 조정(사유 필수)하면 잔여가 바뀌고 이력이 남는다', async () => {
      const member = (await ctx.http().get('/admins/members/search?keyword=3434').set(bearer(admin)).expect(200)).body
        .data.members[0];
      const membershipId = member.currentMembership.id as number;

      await ctx
        .http()
        .put(`/admins/memberships/${membershipId}/adjust`)
        .set(bearer(admin))
        .send({ delta: 1, reason: '' })
        .expect(400);
      await ctx
        .http()
        .put(`/admins/memberships/${membershipId}/adjust`)
        .set(bearer(admin))
        .send({ delta: -11, reason: '과다' })
        .expect(400);
      const res = await ctx
        .http()
        .put(`/admins/memberships/${membershipId}/adjust`)
        .set(bearer(admin))
        .send({ delta: 1, reason: '강사 사정으로 수업 취소 보상' })
        .expect(200);

      expect(res.body.data.remainingCount).toBe(11);
      const detailRes = (await ctx.http().get(`/admins/members/${member.id}`).set(bearer(admin)).expect(200)).body.data;
      expect(detailRes.memberships[0].adjustments[0]).toMatchObject({
        delta: 1,
        beforeCount: 10,
        afterCount: 11,
        reason: '강사 사정으로 수업 취소 보상',
        adjustedBy: { id: adminId },
      });
    });

    it('잔여를 0으로 줄이면 소진으로 보이고, 상태 필터로 거를 수 있다', async () => {
      const member = (await ctx.http().get('/admins/members/search?keyword=3434').set(bearer(admin)).expect(200)).body
        .data.members[0];

      await ctx
        .http()
        .put(`/admins/memberships/${member.currentMembership.id}/adjust`)
        .set(bearer(admin))
        .send({ delta: -11, reason: '정리' })
        .expect(200);

      const exhausted = await ctx.http().get('/admins/members/search?status=exhausted').set(bearer(admin)).expect(200);
      expect(exhausted.body.data.members.map((m: { id: number }) => m.id)).toContain(member.id);
    });

    it('직원 메모를 저장한다', async () => {
      const member = (await ctx.http().get('/admins/members/search?keyword=3434').set(bearer(admin)).expect(200)).body
        .data.members[0];

      await ctx
        .http()
        .put(`/admins/members/${member.id}/memo`)
        .set(bearer(admin))
        .send({ memo: '허리 통증 주의' })
        .expect(200);

      expect((await ctx.http().get(`/admins/members/${member.id}`).set(bearer(admin)).expect(200)).body.data.memo).toBe(
        '허리 통증 주의'
      );
    });
  });
});

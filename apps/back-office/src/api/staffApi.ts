import { request } from './http'
import type { Page, Staff, StaffCreateInput, StaffDetail, StaffListParams, StaffStatus } from './types'

/** GET /admins/staffs/search 쿼리 (core-api AdminStaffQueryDto) */
interface StaffSearchQuery {
  page: number
  limit: number
  sort?: string
  order?: 'ASC' | 'DESC'
  keyword?: string
  statuses?: StaffStatus[]
}

/** GET /admins/staffs/search 응답 */
interface StaffSearchResponse {
  data: { staffs: Staff[]; total: number }
}

export const staffApi = {
  /** 직원 목록·검색·필터 — core-api 연동 완료 (항상 실제 API 호출) */
  list: async (params: StaffListParams): Promise<Page<Staff>> => {
    const query: StaffSearchQuery = {
      page: params.page,
      limit: params.pageSize,
      sort: params.sortField,
      order: params.sortOrder?.toUpperCase() as StaffSearchQuery['order'],
      keyword: params.q,
      statuses: params.status && params.status !== 'all' ? [params.status] : undefined,
    }
    const { data } = await request<StaffSearchResponse>({
      method: 'GET',
      url: '/admins/staffs/search',
      params: query,
      mock: false,
    })
    return { items: data.staffs, total: data.total, page: params.page, pageSize: params.pageSize }
  },
  /** 직원 상세 — core-api 연동 완료 (항상 실제 API 호출) */
  get: async (id: number): Promise<StaffDetail> => {
    const { data } = await request<{ data: Staff & Partial<Pick<StaffDetail, 'instructor'>> }>({
      method: 'GET',
      url: `/admins/staffs/${id}`,
      mock: false,
    })
    // core-api가 연결된 강사 프로필을 아직 내려주지 않는다 — 생기면 그대로 쓴다
    return { ...data, instructor: data.instructor ?? null }
  },
  /** 직원 추가 — core-api 연동 완료 (응답 본문 없음). 강사 역할이면 비공개 강사 프로필이 함께 생긴다 */
  create: async (body: StaffCreateInput): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'POST',
      url: '/admins/staffs',
      body,
      mock: false,
    })
  },
  /** 직원 이름 수정 — core-api 연동 완료 (응답 본문 없음) */
  updateName: async (id: number, name: string): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: `/admins/staffs/${id}/name`,
      body: { name },
      mock: false,
    })
  },
  resetPassword: (id: number, password: string) =>
    request<void>({ method: 'POST', url: `/staff/${id}/password`, body: { password } }),
  /**
   * 퇴사 처리 (준비·활성 → 퇴사) — core-api 연동 완료 (응답 본문 없음).
   * 연결된 강사 프로필은 비공개가 되고, 그 직원의 기존 로그인은 다음 요청부터 끊긴다.
   */
  exit: async (id: number): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: `/admins/staffs/${id}/exit`,
      mock: false,
    })
  },
  /** 복귀 처리 (퇴사 → 활성) — core-api 미구현. 화면에서는 '준비 중'으로 막아 둔다 */
  reinstate: (id: number) => request<Staff>({ method: 'POST', url: `/staff/${id}/reinstate` }),
}

import { request, toFileUrl } from './http'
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

/** GET /admins/staffs/:id 응답 (core-api AdminStaffDetailResponseDto) */
interface StaffDetailResponse extends Staff {
  instructor: { id: number; name: string; profileImageUrl: string | null; isPublic: boolean } | null
}

/** GET /admins/staffs/search 응답 */
interface StaffSearchResponse {
  data: { staffs: Staff[]; total: number }
}

export const staffApi = {
  /** 직원 목록·검색·필터 */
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
    })
    return { items: data.staffs, total: data.total, page: params.page, pageSize: params.pageSize }
  },
  /** 직원 상세. 강사 역할이면 연결된 강사 프로필 요약을 함께 받는다 */
  get: async (id: number): Promise<StaffDetail> => {
    const { data } = await request<{ data: StaffDetailResponse }>({
      method: 'GET',
      url: `/admins/staffs/${id}`,
    })
    const { instructor, ...staff } = data
    return {
      ...staff,
      instructor: instructor
        ? {
            id: instructor.id,
            displayName: instructor.name,
            profileImageUrl: toFileUrl(instructor.profileImageUrl),
            isPublic: instructor.isPublic,
          }
        : null,
    }
  },
  /** 직원 추가 (응답 본문 없음). 강사 역할이면 비공개 강사 프로필이 함께 생긴다 */
  create: async (body: StaffCreateInput): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'POST',
      url: '/admins/staffs',
      body,
    })
  },
  /** 직원 이름 수정 (응답 본문 없음) */
  updateName: async (id: number, name: string): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: `/admins/staffs/${id}/name`,
      body: { name },
    })
  },
  /** 비밀번호 재설정 (관리자) (응답 본문 없음) */
  resetPassword: async (id: number, password: string): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: `/admins/staffs/${id}/password`,
      body: { password },
    })
  },
  /**
   * 퇴사 처리 (준비·활성 → 퇴사) (응답 본문 없음).
   * 연결된 강사 프로필은 비공개가 되고, 그 직원의 기존 로그인은 다음 요청부터 끊긴다.
   */
  exit: async (id: number): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: `/admins/staffs/${id}/exit`,
    })
  },
  /** 복귀 처리 (퇴사 → 활성). 강사 프로필 공개는 따로 켜야 한다 */
  reinstate: async (id: number): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: `/admins/staffs/${id}/reinstate`,
    })
  },
}

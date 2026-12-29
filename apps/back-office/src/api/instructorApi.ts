import { request } from './http'
import type { Instructor, InstructorListParams, InstructorProfileInput, InstructorSortField, Page } from './types'

/** GET /admins/instructors/search 쿼리 (core-api AdminInstructorQueryDto) */
interface InstructorSearchQuery {
  page: number
  limit: number
  sort?: 'name' | 'isPublic' | 'createdAt'
  order?: 'ASC' | 'DESC'
  keyword?: string
  isPublic?: boolean
}

/** core-api 강사 응답 (InstructorResponseDto) */
interface InstructorResponse extends Omit<Instructor, 'displayName' | 'profileImageUrl' | 'createdAt' | 'updatedAt'> {
  name: string
  profileImageUrl: string
  createdAt?: string
  updatedAt?: string
}

/** 화면 정렬 키 → core-api 정렬 컬럼 */
const SORT_FIELD: Record<InstructorSortField, InstructorSearchQuery['sort']> = {
  displayName: 'name',
  isPublic: 'isPublic',
  createdAt: 'createdAt',
}

function toInstructor({ name, profileImageUrl, ...rest }: InstructorResponse): Instructor {
  return {
    ...rest,
    displayName: name,
    // 사진이 없으면 core-api는 빈 문자열을 준다 → 기본 아바타를 쓰도록 null
    profileImageUrl: profileImageUrl || null,
    createdAt: rest.createdAt ?? '',
    updatedAt: rest.updatedAt ?? '',
  }
}

/** 화면 입력 → core-api 수정 요청 (InstructorProfileUpdateDto). 사진(profileImageUrl)은 보내지 않는다 */
function toProfileBody(v: Partial<InstructorProfileInput>) {
  return {
    name: v.displayName ?? '',
    career: v.career ?? '',
    specialties: v.specialties ?? [],
    introduction: v.introduction ?? '',
    isPublic: v.isPublic,
  }
}

export const instructorApi = {
  /** 강사 프로필 목록·검색·공개 필터 — core-api 연동 완료 (항상 실제 API 호출) */
  list: async (params: InstructorListParams): Promise<Page<Instructor>> => {
    const query: InstructorSearchQuery = {
      page: params.page,
      limit: params.pageSize,
      sort: params.sortField ? SORT_FIELD[params.sortField] : undefined,
      order: params.sortOrder?.toUpperCase() as InstructorSearchQuery['order'],
      keyword: params.q,
      isPublic: params.visibility === 'public' ? true : params.visibility === 'private' ? false : undefined,
    }
    const { data } = await request<{ data: { instructors: InstructorResponse[]; total: number } }>({
      method: 'GET',
      url: '/admins/instructors/search',
      params: query,
      mock: false,
    })
    return {
      items: data.instructors.map(toInstructor),
      total: data.total,
      page: params.page,
      pageSize: params.pageSize,
    }
  },
  /** 강사 프로필 상세 (관리자) — core-api 연동 완료 */
  get: async (id: number): Promise<Instructor> => {
    const { data } = await request<{ data: InstructorResponse }>({
      method: 'GET',
      url: `/admins/instructors/${id}`,
      mock: false,
    })
    return toInstructor(data)
  },
  /** 강사 프로필 수정 (관리자) — core-api 연동 완료 (응답 본문 없음). 사진은 사진 업로드 API로 따로 바꾼다 */
  update: async (id: number, body: InstructorProfileInput): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: `/admins/instructors/${id}`,
      body: toProfileBody(body),
      mock: false,
    })
  },
  /** 고객 웹 공개 여부 변경 — core-api 연동 완료 (응답 본문 없음) */
  setVisibility: async (id: number, isPublic: boolean): Promise<void> => {
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: `/admins/instructors/${id}/public`,
      body: { isPublic },
      mock: false,
    })
  },
  /** 내 강사 프로필 (강사 본인, bo-my-instructor-profile) — core-api 연동 완료 */
  getMine: async (): Promise<Instructor> => {
    const { data } = await request<{ data: InstructorResponse }>({
      method: 'GET',
      url: '/admins/instructors/me',
      mock: false,
    })
    return toInstructor(data)
  },
  /** 내 강사 프로필 수정 — core-api 연동 완료 (응답 본문 없음). 공개 여부는 보내지 않는다 */
  updateMine: async (body: Omit<InstructorProfileInput, 'isPublic'>): Promise<void> => {
    const { isPublic: _ignored, ...profile } = toProfileBody(body)
    void _ignored
    await request<{ data: Record<string, never> }>({
      method: 'PUT',
      url: '/admins/instructors/me',
      body: profile,
      mock: false,
    })
  },
}

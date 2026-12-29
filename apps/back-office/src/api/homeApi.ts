import { request, toFileUrl } from './http'
import type { AdminHomeSummary, HomeSummary, InstructorHomeSummary } from './types'

/** GET /admins/home/summary 응답 — 강사 프로필은 core-api 이름(name)으로 온다 */
type HomeSummaryResponse =
  | AdminHomeSummary
  | {
      role: 'instructor'
      profile: Omit<InstructorHomeSummary['profile'], 'displayName'> & { name: string }
    }

export const homeApi = {
  /** 홈 요약. 같은 엔드포인트에서 로그인한 역할에 맞는 요약을 준다 */
  summary: async (): Promise<HomeSummary> => {
    const { data } = await request<{ data: HomeSummaryResponse }>({ method: 'GET', url: '/admins/home/summary' })
    if (data.role === 'admin') return data
    const { name, profileImageUrl, ...profile } = data.profile
    return { role: 'instructor', profile: { ...profile, displayName: name, profileImageUrl: toFileUrl(profileImageUrl) } }
  },
}

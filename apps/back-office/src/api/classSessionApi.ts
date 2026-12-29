import { request } from './http'
import type { ClassSession, ClassSessionCreateInput, ClassType } from './types'

/** 시간표 — 조회는 관리자·강사(자기 수업만), 생성·변경·취소는 관리자 */
export const classSessionApi = {
  list: async (params: { from: string; to: string; instructorId?: number; classType?: ClassType }): Promise<ClassSession[]> => {
    const { data } = await request<{ data: { sessions: ClassSession[] } }>({
      method: 'GET',
      url: '/admins/class-sessions',
      params,
    })
    return data.sessions
  },
  get: async (id: number): Promise<ClassSession> => {
    const { data } = await request<{ data: ClassSession }>({ method: 'GET', url: `/admins/class-sessions/${id}` })
    return data
  },
  create: async (body: ClassSessionCreateInput): Promise<{ count: number }> => {
    const { data } = await request<{ data: { count: number } }>({ method: 'POST', url: '/admins/class-sessions', body })
    return data
  },
  changeInstructor: async (id: number, instructorId: number): Promise<void> => {
    await request({ method: 'PUT', url: `/admins/class-sessions/${id}/instructor`, body: { instructorId } })
  },
  /** 수업 취소 — 예약됨 예약을 모두 취소하고 횟수를 돌려준다 */
  cancel: async (id: number, reason: string): Promise<{ canceledReservations: number }> => {
    const { data } = await request<{ data: { canceledReservations: number } }>({
      method: 'PUT',
      url: `/admins/class-sessions/${id}/cancel`,
      body: { reason },
    })
    return data
  },
}

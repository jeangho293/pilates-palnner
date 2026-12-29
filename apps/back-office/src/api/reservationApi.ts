import { request } from './http'
import type { AvailableMembership, SessionRoster } from './types'

/** 예약 명단·대리 예약·출석 보정 — 명단·보정은 강사도(자기 수업만), 대리 예약·취소는 관리자 */
export const reservationApi = {
  roster: async (sessionId: number): Promise<SessionRoster> => {
    const { data } = await request<{ data: SessionRoster }>({ method: 'GET', url: `/admins/class-sessions/${sessionId}/roster` })
    return data
  },
  availableMemberships: async (memberId: number, sessionId: number): Promise<AvailableMembership[]> => {
    const { data } = await request<{ data: { memberships: AvailableMembership[] } }>({
      method: 'GET',
      url: `/admins/members/${memberId}/available-memberships`,
      params: { classSessionId: sessionId },
    })
    return data.memberships
  },
  reserve: async (sessionId: number, body: { memberId: number; membershipId?: number }): Promise<{ id: number; remainingCount: number }> => {
    const { data } = await request<{ data: { id: number; remainingCount: number } }>({
      method: 'POST',
      url: `/admins/class-sessions/${sessionId}/reservations`,
      body,
    })
    return data
  },
  cancel: async (id: number, restoreCount?: boolean): Promise<{ countRestored: boolean; beforeDeadline: boolean }> => {
    const { data } = await request<{ data: { countRestored: boolean; beforeDeadline: boolean } }>({
      method: 'PUT',
      url: `/admins/reservations/${id}/cancel`,
      body: restoreCount === undefined ? {} : { restoreCount },
    })
    return data
  },
  correctAttendance: async (id: number, body: { status: 'attended' | 'absent'; reason?: string }): Promise<void> => {
    await request({ method: 'PUT', url: `/admins/reservations/${id}/attendance`, body })
  },
}

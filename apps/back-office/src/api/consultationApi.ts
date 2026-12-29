import { request } from './http'
import type {
  ConsultationCard,
  ConsultationChannel,
  ConsultationCreateInput,
  ConsultationDetail,
  ConsultationStageInput,
} from './types'

/** 상담 CRM (관리자 전용) */
export const consultationApi = {
  board: async (params: { keyword?: string; assigneeId?: number; channel?: ConsultationChannel }): Promise<ConsultationCard[]> => {
    const { data } = await request<{ data: { consultations: ConsultationCard[] } }>({
      method: 'GET',
      url: '/admins/consultations/board',
      params,
    })
    return data.consultations
  },
  get: async (id: number): Promise<ConsultationDetail> => {
    const { data } = await request<{ data: ConsultationDetail }>({ method: 'GET', url: `/admins/consultations/${id}` })
    return data
  },
  create: async (body: ConsultationCreateInput): Promise<{ id: number }> => {
    const { data } = await request<{ data: { id: number } }>({ method: 'POST', url: '/admins/consultations', body })
    return data
  },
  changeStage: async (id: number, body: ConsultationStageInput): Promise<{ stage: string; memberId: number | null }> => {
    const { data } = await request<{ data: { stage: string; memberId: number | null } }>({
      method: 'PUT',
      url: `/admins/consultations/${id}/stage`,
      body,
    })
    return data
  },
  changeAssignee: async (id: number, assigneeId: number | null): Promise<void> => {
    await request({ method: 'PUT', url: `/admins/consultations/${id}/assignee`, body: { assigneeId } })
  },
  changeTrialSession: async (id: number, trialSessionId: number): Promise<void> => {
    await request({ method: 'PUT', url: `/admins/consultations/${id}/trial-session`, body: { trialSessionId } })
  },
  addNote: async (id: number, content: string): Promise<void> => {
    await request({ method: 'POST', url: `/admins/consultations/${id}/notes`, body: { content } })
  },
}

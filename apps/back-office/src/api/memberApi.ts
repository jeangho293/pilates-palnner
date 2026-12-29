import { request } from './http'
import type { MemberDetail, MemberListItem, MemberListParams, MembershipStatus, Page } from './types'

/** 회원·회원권 (관리자 전용) */
export const memberApi = {
  list: async (params: MemberListParams): Promise<Page<MemberListItem>> => {
    const { data } = await request<{ data: { members: MemberListItem[]; total: number } }>({
      method: 'GET',
      url: '/admins/members/search',
      params: {
        page: params.page,
        limit: params.pageSize,
        sort: params.sortField,
        order: params.sortOrder?.toUpperCase(),
        keyword: params.q,
        status: params.status && params.status !== 'all' ? params.status : undefined,
      },
    })
    return { items: data.members, total: data.total, page: params.page, pageSize: params.pageSize }
  },
  get: async (id: number): Promise<MemberDetail> => {
    const { data } = await request<{ data: MemberDetail }>({ method: 'GET', url: `/admins/members/${id}` })
    return data
  },
  changeMemo: async (id: number, memo: string): Promise<void> => {
    await request({ method: 'PUT', url: `/admins/members/${id}/memo`, body: { memo } })
  },
  adjust: async (
    membershipId: number,
    body: { delta: number; reason: string },
  ): Promise<{ remainingCount: number; status: MembershipStatus }> => {
    const { data } = await request<{ data: { remainingCount: number; status: MembershipStatus } }>({
      method: 'PUT',
      url: `/admins/memberships/${membershipId}/adjust`,
      body,
    })
    return data
  },
}

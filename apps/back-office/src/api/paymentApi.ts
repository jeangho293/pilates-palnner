import { request } from './http'
import type { Page, PaymentDetail, PaymentListItem, PaymentListParams } from './types'

/** 결제 내역·환불 (관리자 전용) */
export const paymentApi = {
  list: async (params: PaymentListParams): Promise<Page<PaymentListItem>> => {
    const { data } = await request<{ data: { payments: PaymentListItem[]; total: number } }>({
      method: 'GET',
      url: '/admins/payments/search',
      params: {
        page: params.page,
        limit: params.pageSize,
        sort: params.sortField,
        order: params.sortOrder?.toUpperCase(),
        keyword: params.q,
        status: params.status && params.status !== 'all' ? params.status : undefined,
      },
    })
    return { items: data.payments, total: data.total, page: params.page, pageSize: params.pageSize }
  },
  get: async (id: number): Promise<PaymentDetail> => {
    const { data } = await request<{ data: PaymentDetail }>({ method: 'GET', url: `/admins/payments/${id}` })
    return data
  },
  refund: async (id: number, reason: string): Promise<{ refundedAmount: number; canceledReservations: number }> => {
    const { data } = await request<{ data: { refundedAmount: number; canceledReservations: number } }>({
      method: 'POST',
      url: `/admins/payments/${id}/refund`,
      body: { reason },
    })
    return data
  },
}

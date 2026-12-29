import { request } from './http'
import type {
  MembershipProduct,
  MembershipProductCreateInput,
  MembershipProductListParams,
  Page,
} from './types'

/** 회원권 상품 (관리자 전용) */
export const membershipProductApi = {
  list: async (params: MembershipProductListParams): Promise<Page<MembershipProduct>> => {
    const { data } = await request<{ data: { products: MembershipProduct[]; total: number } }>({
      method: 'GET',
      url: '/admins/membership-products',
      params: {
        page: params.page,
        limit: params.pageSize,
        sort: params.sortField,
        order: params.sortOrder?.toUpperCase(),
        status: params.status && params.status !== 'all' ? params.status : undefined,
      },
    })
    return { items: data.products, total: data.total, page: params.page, pageSize: params.pageSize }
  },
  create: async (body: MembershipProductCreateInput): Promise<MembershipProduct> => {
    const { data } = await request<{ data: MembershipProduct }>({ method: 'POST', url: '/admins/membership-products', body })
    return data
  },
  stopSale: async (id: number): Promise<void> => {
    await request({ method: 'PUT', url: `/admins/membership-products/${id}/stop` })
  },
  resumeSale: async (id: number): Promise<void> => {
    await request({ method: 'PUT', url: `/admins/membership-products/${id}/resume` })
  },
}

import { request } from './http'
import type { CustomerDetail, CustomerListItem, CustomerListParams, Page } from './types'

/** GET /admins/customers/search 쿼리 (core-api AdminCustomerQueryDto) */
interface CustomerSearchQuery {
  page: number
  limit: number
  sort?: CustomerListParams['sortField']
  order?: 'ASC' | 'DESC'
  /** 이름 일부 또는 휴대폰 번호 뒷자리 */
  keyword?: string
  joined?: 'thisWeek'
}

/** 고객 조회 (관리자 전용) — core-api 연동 완료 (항상 실제 API 호출). 백오피스는 조회만 한다 */
export const customerApi = {
  list: async (params: CustomerListParams): Promise<Page<CustomerListItem>> => {
    const query: CustomerSearchQuery = {
      page: params.page,
      limit: params.pageSize,
      sort: params.sortField,
      order: params.sortOrder?.toUpperCase() as CustomerSearchQuery['order'],
      keyword: params.q,
      joined: params.joined === 'thisWeek' ? 'thisWeek' : undefined,
    }
    const { data } = await request<{ data: { customers: CustomerListItem[]; total: number } }>({
      method: 'GET',
      url: '/admins/customers/search',
      params: query,
      mock: false,
    })
    return { items: data.customers, total: data.total, page: params.page, pageSize: params.pageSize }
  },
  get: async (id: number): Promise<CustomerDetail> => {
    const { data } = await request<{ data: CustomerDetail }>({
      method: 'GET',
      url: `/admins/customers/${id}`,
      mock: false,
    })
    return data
  },
  /** 휴대폰 번호 전체 보기 (관리자 전용) */
  revealPhone: async (id: number): Promise<{ phoneNumber: string | null }> => {
    const { data } = await request<{ data: { phoneNumber: string | null } }>({
      method: 'GET',
      url: `/admins/customers/${id}/phone`,
      mock: false,
    })
    return data
  },
}

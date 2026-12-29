import { useQuery } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { classSessionApi } from '../../api/classSessionApi'
import { membershipProductApi } from '../../api/membershipProductApi'
import { staffApi } from '../../api/staffApi'

/** 담당 직원으로 고를 수 있는 활성 직원 */
export function useAssigneeOptions() {
  return useQuery({
    queryKey: ['staff', 'assignee-options'],
    queryFn: async () => {
      const page = await staffApi.list({ page: 1, pageSize: 100, sortField: 'name', sortOrder: 'asc', status: 'active' })
      return page.items.map((s) => ({ value: s.id, label: s.role === 'admin' ? `${s.name} (관리자)` : s.name }))
    },
    staleTime: 60_000,
  })
}

/** 체험 배정할 수 있는 앞으로 4주의 예정 수업 (정원이 찬 수업은 비활성) */
export function useTrialSessionOptions(enabled: boolean) {
  return useQuery({
    queryKey: ['class-sessions', 'trial-options'],
    enabled,
    queryFn: async () => {
      const from = dayjs()
      const sessions = await classSessionApi.list({ from: from.format('YYYY-MM-DD'), to: from.add(27, 'day').format('YYYY-MM-DD') })
      return sessions
        .filter((s) => s.status === 'scheduled')
        .map((s) => {
          const start = dayjs(s.startedOn)
          const full = s.bookedCount >= s.capacity
          return {
            value: s.id,
            disabled: full,
            label: `${start.format('M/D(dd) HH:mm')} ${s.title} · ${s.instructor.name} · ${s.bookedCount}/${s.capacity}${full ? ' · 정원 마감' : ''}`,
          }
        })
    },
  })
}

/** 등록할 때 고를 수 있는 판매 중 상품 */
export function useOnSaleProducts(enabled: boolean) {
  return useQuery({
    queryKey: ['membership-products', 'on-sale'],
    enabled,
    queryFn: async () => (await membershipProductApi.list({ page: 1, pageSize: 100, sortField: 'name', sortOrder: 'asc', status: 'on_sale' })).items,
  })
}

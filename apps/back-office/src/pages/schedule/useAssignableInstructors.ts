import { useQuery } from '@tanstack/react-query'
import { instructorApi } from '../../api/instructorApi'

/** 수업에 배정할 수 있는 강사 (퇴사하지 않은 직원의 강사 프로필) — 관리자 전용 */
export function useAssignableInstructors(enabled: boolean) {
  return useQuery({
    queryKey: ['instructors', 'assignable'],
    enabled,
    queryFn: async () => {
      const page = await instructorApi.list({ page: 1, pageSize: 100, sortField: 'displayName', sortOrder: 'asc' })
      return page.items
        .filter((i) => i.staff.status !== 'exited')
        .map((i) => ({ value: i.id, label: i.displayName === i.staff.name ? i.displayName : `${i.displayName} (${i.staff.name})` }))
    },
    staleTime: 60_000,
  })
}

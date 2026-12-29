import dayjs from 'dayjs'

export const formatDate = (v: string | null | undefined) => (v ? dayjs(v).format('YYYY-MM-DD') : '-')
export const formatDateTime = (v: string | null | undefined) =>
  v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-'

export const ROLE_LABEL = { admin: '관리자', instructor: '강사' } as const

export const STAFF_STATUS_LABEL = { ready: '준비', active: '활성', exited: '퇴사' } as const
/** 상태 Tag 색 (antd preset) */
export const STAFF_STATUS_COLOR = { ready: 'processing', active: 'success', exited: 'default' } as const

export const CLASS_TYPE_LABEL = { group: '그룹 수업', private: '개인 수업' } as const

export const MEMBERSHIP_PRODUCT_STATUS_LABEL = { on_sale: '판매 중', stopped: '판매 중지' } as const

/** 금액 (예: 300,000원) */
export const formatWon = (v: number | null | undefined) => (v === null || v === undefined ? '-' : `${v.toLocaleString('ko-KR')}원`)

export const CONSULTATION_STAGE_LABEL = {
  applied: '신청',
  contacted: '연락 완료',
  trial_scheduled: '체험 예약',
  trial_done: '체험 완료',
  enrolled: '등록 완료',
  dropped: '이탈',
} as const

/** 칸반 열 순서 */
export const CONSULTATION_STAGES = ['applied', 'contacted', 'trial_scheduled', 'trial_done', 'enrolled', 'dropped'] as const

/** 허용 단계 이동 (core-api와 같은 규칙) */
export const CONSULTATION_NEXT_STAGES = {
  applied: ['contacted', 'dropped'],
  contacted: ['trial_scheduled', 'enrolled', 'dropped'],
  trial_scheduled: ['trial_done', 'dropped'],
  trial_done: ['enrolled', 'dropped'],
  enrolled: [],
  dropped: [],
} as const

export const CHANNEL_LABEL = { web: '고객 웹', phone: '전화' } as const

export const DESIRED_CLASS_TYPE_LABEL = { group: '그룹', private: '개인', undecided: '미정' } as const

export const LEAD_SOURCE_LABEL = {
  search: '검색',
  instagram: '인스타그램',
  blog: '블로그',
  referral: '지인 소개',
  walk_in: '방문',
  other: '기타',
} as const

export const MEMBERSHIP_STATUS_LABEL = { active: '사용 중', holding: '홀딩', expired: '만료', exhausted: '소진', refunded: '환불' } as const
export const MEMBERSHIP_STATUS_COLOR = {
  active: 'success',
  holding: 'warning',
  expired: 'default',
  exhausted: 'error',
  refunded: 'default',
} as const

export const HOLDING_STATUS_LABEL = { holding: '홀딩', released: '조기 해제', ended: '기간 종료' } as const

export const RESERVATION_STATUS_LABEL = { reserved: '예약됨', canceled: '취소', attended: '출석', absent: '결석' } as const
export const RESERVATION_STATUS_COLOR = { reserved: 'processing', canceled: 'default', attended: 'success', absent: 'error' } as const
export const CANCEL_REASON_LABEL = { member: '회원 취소', staff: '직원 취소', session_canceled: '수업 취소', refunded: '환불' } as const

export const PAYMENT_METHOD_LABEL = { toss: '토스(테스트)', onsite: '현장 결제' } as const
export const PAYMENT_STATUS_LABEL = { pending: '대기', paid: '완료', failed: '실패', refunded: '환불' } as const
export const PAYMENT_STATUS_COLOR = { pending: 'default', paid: 'success', failed: 'error', refunded: 'warning' } as const

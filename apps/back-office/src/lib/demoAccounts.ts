/** mock 시드 직원 계정 (core-api 로컬 DB 시드와 같은 값). 아직 mock인 API가 쓰는 직원 데이터에 쓴다 */
export const DEMO_ACCOUNTS = {
  admin: { email: 'admin@pilates.dev', password: 'admin1234!' },
  instructor: { email: 'sujin@pilates.dev', password: 'sujin1234!' },
  /** 준비 상태 — 아직 로그인한 적 없음. 첫 로그인하면 활성으로 바뀐다 */
  ready: { email: 'haneul@pilates.dev', password: 'haneul1234!' },
  /** 퇴사 직원 — 로그인 거부 */
  exited: { email: 'minji@pilates.dev', password: 'minji1234!' },
} as const

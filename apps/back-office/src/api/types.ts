/** core-api 계약(예정)에 맞춘 백오피스 도메인 타입. 실제 API 확정 시 이 파일만 맞추면 된다. */

export type Role = 'admin' | 'instructor'

export type SortOrder = 'asc' | 'desc'

export interface ListParams<F extends string = string> {
  page: number
  pageSize: number
  sortField?: F
  sortOrder?: SortOrder
  q?: string
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

/** 로그인한 직원 (GET /auth/me) */
export interface Me {
  id: number
  email: string
  name: string
  role: Role
  status: StaffStatus
}

/** POST /admins/auth/login 응답 (core-api) */
export interface LoginResult {
  /** 유효 기간 1일 */
  accessToken: string
}

/** 직원 상태: 준비(생성 직후, 첫 로그인 전) → 활성 → 퇴사 */
export type StaffStatus = 'ready' | 'active' | 'exited'

export interface Staff {
  id: number
  email: string
  name: string
  role: Role
  status: StaffStatus
  lastLoginOn: string | null
  createdAt: string
  updatedAt: string
}

export interface StaffDetail extends Staff {
  instructor: Pick<Instructor, 'id' | 'displayName' | 'profileImageUrl' | 'isPublic'> | null
}

export type StaffSortField = 'name' | 'email' | 'role' | 'status' | 'lastLoginOn' | 'createdAt'
export type StaffStatusFilter = 'all' | StaffStatus

export interface StaffListParams extends ListParams<StaffSortField> {
  status?: StaffStatusFilter
}

export interface StaffCreateInput {
  name: string
  email: string
  role: Role
  password: string
}

export interface Instructor {
  id: number
  staffId: number
  displayName: string
  profileImageUrl: string | null
  career: string
  specialties: string[]
  introduction: string
  isPublic: boolean
  createdAt: string
  updatedAt: string
  staff: Pick<Staff, 'id' | 'name' | 'email' | 'status'>
}

/** 연결된 직원 이메일 정렬은 하지 않는다 (core-api가 staff를 조인하지 않음) */
export type InstructorSortField = 'displayName' | 'isPublic' | 'createdAt'
export type InstructorVisibilityFilter = 'all' | 'public' | 'private'

export interface InstructorListParams extends ListParams<InstructorSortField> {
  visibility?: InstructorVisibilityFilter
}

/** 강사 프로필 수정 입력. 공개 여부는 관리자만 보낸다. */
export interface InstructorProfileInput {
  displayName: string
  profileImageUrl: string | null
  career: string
  specialties: string[]
  introduction: string
  isPublic?: boolean
}

export interface CustomerListItem {
  id: number
  name: string
  /** 서버가 가운데 자리를 가려서 내려준다 (010-****-5678) */
  phoneNumberMasked: string | null
  privacyAgreedOn: string | null
  createdAt: string
}

export interface CustomerDetail extends CustomerListItem {
  kakaoLinked: boolean
  updatedAt: string
}

export type CustomerSortField = 'name' | 'createdAt' | 'privacyAgreedOn'
export type CustomerJoinedFilter = 'all' | 'thisWeek'

export interface CustomerListParams extends ListParams<CustomerSortField> {
  joined?: CustomerJoinedFilter
}

export interface AdminHomeSummary {
  role: 'admin'
  /** 상태별 직원 수. admins·instructors는 활성 직원 중 역할별 수 */
  staff: { ready: number; active: number; exited: number; admins: number; instructors: number }
  instructors: { public: number; total: number; private: number; needsWriting: number }
  customers: { thisWeek: number; total: number }
}

export interface InstructorHomeSummary {
  role: 'instructor'
  profile: Pick<Instructor, 'id' | 'displayName' | 'profileImageUrl' | 'isPublic' | 'specialties' | 'updatedAt'>
}

export type HomeSummary = AdminHomeSummary | InstructorHomeSummary

// ── 백오피스 MVP2 ──────────────────────────────────────────

/** 수업 종류 (수업 일정·회원권 상품·회원권 공용) */
export type ClassType = 'group' | 'private'

export type MembershipProductStatus = 'on_sale' | 'stopped'

/** 회원권 상품 (GET /admins/membership-products) */
export interface MembershipProduct {
  id: number
  name: string
  classType: ClassType
  totalCount: number
  validDays: number
  price: number
  status: MembershipProductStatus
  createdAt: string
  updatedAt: string
}

export type MembershipProductSortField = 'name' | 'classType' | 'totalCount' | 'validDays' | 'price' | 'createdAt'
export type MembershipProductStatusFilter = 'all' | MembershipProductStatus

export interface MembershipProductListParams extends ListParams<MembershipProductSortField> {
  status?: MembershipProductStatusFilter
}

export type MembershipProductCreateInput = Pick<MembershipProduct, 'name' | 'classType' | 'totalCount' | 'validDays' | 'price'>

export type ClassSessionStatus = 'scheduled' | 'canceled' | 'finished'

/** 수업 일정 (GET /admins/class-sessions) — 시각은 KST `YYYY-MM-DD HH:mm:ss` */
export interface ClassSession {
  id: number
  classType: ClassType
  title: string
  startedOn: string
  endedOn: string
  capacity: number
  /** 예약(예약됨·출석·결석) + 체험 배정 인원 */
  bookedCount: number
  status: ClassSessionStatus
  canceledReason: string | null
  recurrenceGroupId: string | null
  instructor: { id: number; name: string }
}

export interface ClassSessionCreateInput {
  classType: ClassType
  title: string
  instructorId: number
  /** YYYY-MM-DD */
  date: string
  /** HH:mm */
  startTime: string
  endTime: string
  capacity: number
  /** 매주 반복: ISO 요일(1=월…7=일), 1~12주 */
  repeat?: { weekdays: number[]; weeks: number }
}

export type ConsultationStage = 'applied' | 'contacted' | 'trial_scheduled' | 'trial_done' | 'enrolled' | 'dropped'
export type ConsultationChannel = 'web' | 'phone'
export type DesiredClassType = 'group' | 'private' | 'undecided'
export type LeadSource = 'search' | 'instagram' | 'blog' | 'referral' | 'walk_in' | 'other'

/** 상담 CRM 카드 (GET /admins/consultations/board) */
export interface ConsultationCard {
  id: number
  name: string
  phoneNumberMasked: string
  channel: ConsultationChannel
  desiredClassType: DesiredClassType
  leadSource: LeadSource
  stage: ConsultationStage
  stageChangedOn: string
  /** 현재 단계에 머문 시간(시간) */
  hoursInStage: number
  assignee: { id: number; name: string } | null
  trialSession: { id: number; title: string; startedOn: string; instructorName: string } | null
  dropReason: string | null
  memberId: number | null
  createdAt: string
}

export interface ConsultationDetail extends ConsultationCard {
  phoneNumber: string
  desiredTimeSlot: string | null
  inquiry: string | null
  customerId: number | null
  notes: { id: number; content: string; author: { id: number; name: string }; createdAt: string }[]
  histories: {
    id: number
    fromStage: ConsultationStage | null
    toStage: ConsultationStage
    reason: string | null
    changedBy: { id: number; name: string } | null
    createdAt: string
  }[]
}

export interface ConsultationCreateInput {
  name: string
  phoneNumber: string
  desiredClassType: DesiredClassType
  desiredTimeSlot?: string
  leadSource: LeadSource
  inquiry?: string
  assigneeId?: number
}

export interface ConsultationStageInput {
  stage: ConsultationStage
  trialSessionId?: number
  dropReason?: string
  enrollment?: { productId: number; startedOn: string; paidAmount: number }
}

export type MembershipStatus = 'active' | 'holding' | 'expired' | 'exhausted' | 'refunded'

export interface MembershipSummary {
  id: number
  productName: string
  classType: ClassType
  totalCount: number
  remainingCount: number
  startedOn: string
  expiredOn: string
  status: MembershipStatus
}

/** 회원 목록 항목 (GET /admins/members/search) */
export interface MemberListItem {
  id: number
  name: string
  phoneNumberMasked: string | null
  registeredOn: string
  currentMembership: MembershipSummary | null
}

export interface MemberDetail {
  id: number
  name: string
  phoneNumber: string
  phoneNumberMasked: string | null
  memo: string | null
  registeredOn: string
  customerId: number | null
  sourceConsultationId: number | null
  memberships: (MembershipSummary & {
    paidAmount: number
    paymentMethod: 'onsite' | 'toss'
    issuedBy: { id: number; name: string } | null
    createdAt: string
    adjustments: {
      id: number
      delta: number
      beforeCount: number
      afterCount: number
      reason: string
      adjustedBy: { id: number; name: string }
      createdAt: string
    }[]
    paymentId: number | null
    refundedOn: string | null
    holdings: MembershipHolding[]
  })[]
  /** 다가오는 예약 (예약됨) */
  upcomingReservations: { id: number; sessionId: number; title: string; startedOn: string; instructorName: string }[]
}

export type MembershipHoldingStatus = 'holding' | 'released' | 'ended'

export interface MembershipHolding {
  id: number
  startedOn: string
  endedOn: string
  days: number
  status: MembershipHoldingStatus
  reason: string | null
  createdBy: { id: number; name: string }
  releasedOn: string | null
  createdAt: string
}

// ── 백오피스 MVP3: 예약·출석 ──
export type ReservationStatus = 'reserved' | 'canceled' | 'attended' | 'absent'
export type ReservationCancelReason = 'member' | 'staff' | 'session_canceled' | 'refunded'

export interface RosterReservation {
  id: number
  status: ReservationStatus
  member: { id: number; name: string; phoneNumberMasked: string | null }
  membership: { id: number; productName: string; remainingCount: number; totalCount: number } | null
  checkedInOn: string | null
  reservedBy: { id: number; name: string } | null
  canceledOn: string | null
  canceledBy: { id: number; name: string } | null
  cancelReason: ReservationCancelReason | null
  countRestored: boolean
  createdAt: string
  corrections: {
    id: number
    fromStatus: ReservationStatus
    toStatus: ReservationStatus
    reason: string | null
    correctedBy: { id: number; name: string }
    createdAt: string
  }[]
}

export interface SessionRoster {
  session: ClassSession
  reservations: RosterReservation[]
}

export interface AvailableMembership {
  id: number
  productName: string
  classType: ClassType
  remainingCount: number
  totalCount: number
  expiredOn: string
  usable: boolean
  unusableReason: string | null
}

// ── 백오피스 MVP3: 결제 ──
export type PaymentMethod = 'toss' | 'onsite'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded'
export type PaymentSortField = 'paidOn' | 'amount' | 'createdAt'
export type PaymentStatusFilter = 'all' | PaymentStatus

export interface PaymentListItem {
  id: number
  orderId: string
  member: { id: number; name: string }
  productName: string
  method: PaymentMethod
  status: PaymentStatus
  amount: number
  refundedAmount: number | null
  paidOn: string | null
  createdAt: string
}

export interface PaymentListParams extends ListParams<PaymentSortField> {
  status?: PaymentStatusFilter
}

export interface PaymentDetail extends Omit<PaymentListItem, 'refundedAmount'> {
  paymentKeyMasked: string | null
  failureReason: string | null
  recordedBy: { id: number; name: string } | null
  refund: { amount: number; refundedOn: string; reason: string; refundedBy: { id: number; name: string } | null } | null
  membership: (Pick<MembershipSummary, 'id' | 'productName' | 'remainingCount' | 'totalCount' | 'expiredOn' | 'status'>) | null
  refundPreview: { amount: number; remainingCount: number | null; totalCount: number | null } | null
}

// ── 백오피스 MVP3: 설정·QR ──
export interface CenterSetting {
  cancelDeadlineHours: number
  updatedBy: { id: number; name: string } | null
  updatedAt: string | null
}

export interface AttendanceQr {
  date: string
  token: string
  checkInPath: string
}

export type MemberSortField = 'name' | 'registeredOn' | 'remainingCount' | 'expiredOn'
export type MemberStatusFilter = 'all' | MembershipStatus

export interface MemberListParams extends ListParams<MemberSortField> {
  status?: MemberStatusFilter
}

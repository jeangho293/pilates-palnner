/** 화면 경로 (와이어프레임 화면 id와 대응) */
export const paths = {
  login: '/login', // bo-login
  home: '/', // bo-home
  staffList: '/staff', // bo-staff-list
  staffDetail: (id: number | string) => `/staff/${id}`, // bo-staff-detail
  instructorList: '/instructors', // bo-instructor-list
  instructorEdit: (id: number | string) => `/instructors/${id}/edit`, // bo-instructor-edit
  myInstructorProfile: '/my/instructor-profile', // bo-my-instructor-profile
  customerList: '/customers', // bo-customer-list
  customerDetail: (id: number | string) => `/customers/${id}`, // bo-customer-detail
  myInfo: '/my/info', // bo-my-info
  forbidden: '/403', // bo-forbidden
  // 백오피스 MVP2
  membershipProducts: '/membership-products', // bo-membership-products
  schedule: '/schedule', // bo-schedule (강사는 내 수업 일정)
  consultationBoard: '/consultations', // bo-consultation-board
  consultationDetail: (id: number | string) => `/consultations/${id}`, // bo-consultation-detail
  memberList: '/members', // bo-member-list
  memberDetail: (id: number | string) => `/members/${id}`, // bo-member-detail
  // 백오피스 MVP3
  sessionRoster: (id: number | string) => `/schedule/sessions/${id}`, // bo-session-roster
  attendanceQr: '/attendance-qr', // bo-attendance-qr
  paymentList: '/payments', // bo-payment-list
  paymentDetail: (id: number | string) => `/payments/${id}`, // bo-payment-detail
  settings: '/settings', // bo-settings
} as const

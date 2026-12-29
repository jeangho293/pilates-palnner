import { createBrowserRouter } from 'react-router-dom'
import { FullPageSpin } from '../components/FullPageSpin'
import { AppLayout } from '../layout/AppLayout'
import { RequireAuth } from './RequireAuth'
import { Root } from './Root'
import { ADMIN_ONLY, ALL_ROLES, INSTRUCTOR_ONLY, type RouteHandle } from './handle'
import { paths } from './paths'

const h = (handle: RouteHandle) => handle

const center = { title: '센터 관리' }
const ops = { title: '운영' }

export const router = createBrowserRouter([
  {
    element: <Root />,
    // 첫 화면의 lazy 라우트를 불러오는 동안 보여줄 화면 (없으면 react-router가 경고를 남긴다)
    HydrateFallback: FullPageSpin,
    children: [
      {
        path: paths.login,
        lazy: async () => ({ Component: (await import('../pages/LoginPage')).LoginPage }),
      },
      {
        element: (
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        ),
        children: [
          {
            index: true,
            handle: h({ roles: ALL_ROLES }),
            lazy: async () => ({ Component: (await import('../pages/HomePage')).HomePage }),
          },
          {
            path: 'staff',
            handle: h({ roles: ADMIN_ONLY, crumbs: [center, { title: '직원 관리', path: paths.staffList }] }),
            children: [
              {
                index: true,
                lazy: async () => ({ Component: (await import('../pages/staff/StaffListPage')).StaffListPage }),
              },
              {
                path: ':staffId',
                lazy: async () => ({
                  Component: (await import('../pages/staff/StaffDetailPage')).StaffDetailPage,
                }),
              },
            ],
          },
          {
            path: 'instructors',
            handle: h({
              roles: ADMIN_ONLY,
              crumbs: [center, { title: '강사 프로필', path: paths.instructorList }],
            }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('../pages/instructors/InstructorListPage')).InstructorListPage,
                }),
              },
              {
                path: ':instructorId/edit',
                lazy: async () => ({
                  Component: (await import('../pages/instructors/InstructorEditPage')).InstructorEditPage,
                }),
              },
            ],
          },
          {
            path: 'customers',
            handle: h({ roles: ADMIN_ONLY, crumbs: [center, { title: '고객', path: paths.customerList }] }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('../pages/customers/CustomerListPage')).CustomerListPage,
                }),
              },
              {
                path: ':customerId',
                lazy: async () => ({
                  Component: (await import('../pages/customers/CustomerDetailPage')).CustomerDetailPage,
                }),
              },
            ],
          },
          {
            path: 'consultations',
            handle: h({ roles: ADMIN_ONLY, crumbs: [ops, { title: '상담 CRM', path: paths.consultationBoard }] }),
            children: [
              {
                index: true,
                lazy: async () => ({
                  Component: (await import('../pages/consultations/ConsultationBoardPage')).ConsultationBoardPage,
                }),
              },
              {
                path: ':consultationId',
                lazy: async () => ({
                  Component: (await import('../pages/consultations/ConsultationDetailPage')).ConsultationDetailPage,
                }),
              },
            ],
          },
          {
            path: 'members',
            handle: h({ roles: ADMIN_ONLY, crumbs: [ops, { title: '회원·회원권', path: paths.memberList }] }),
            children: [
              {
                index: true,
                lazy: async () => ({ Component: (await import('../pages/members/MemberListPage')).MemberListPage }),
              },
              {
                path: ':memberId',
                lazy: async () => ({ Component: (await import('../pages/members/MemberDetailPage')).MemberDetailPage }),
              },
            ],
          },
          {
            path: 'schedule',
            handle: h({ roles: ALL_ROLES, crumbs: [ops, { title: '시간표', path: paths.schedule }] }),
            children: [
              {
                index: true,
                lazy: async () => ({ Component: (await import('../pages/schedule/SchedulePage')).SchedulePage }),
              },
              {
                path: 'sessions/:sessionId',
                lazy: async () => ({ Component: (await import('../pages/schedule/SessionRosterPage')).SessionRosterPage }),
              },
            ],
          },
          {
            path: 'attendance-qr',
            handle: h({ roles: ADMIN_ONLY, crumbs: [ops, { title: '출석 QR' }] }),
            lazy: async () => ({ Component: (await import('../pages/attendance/AttendanceQrPage')).AttendanceQrPage }),
          },
          {
            path: 'payments',
            handle: h({ roles: ADMIN_ONLY, crumbs: [ops, { title: '결제 내역', path: paths.paymentList }] }),
            children: [
              {
                index: true,
                lazy: async () => ({ Component: (await import('../pages/payments/PaymentListPage')).PaymentListPage }),
              },
              {
                path: ':paymentId',
                lazy: async () => ({ Component: (await import('../pages/payments/PaymentDetailPage')).PaymentDetailPage }),
              },
            ],
          },
          {
            path: 'settings',
            handle: h({ roles: ADMIN_ONLY, crumbs: [center, { title: '센터 설정' }] }),
            lazy: async () => ({ Component: (await import('../pages/settings/SettingsPage')).SettingsPage }),
          },
          {
            path: 'membership-products',
            handle: h({ roles: ADMIN_ONLY, crumbs: [ops, { title: '회원권 상품' }] }),
            lazy: async () => ({
              Component: (await import('../pages/membership/MembershipProductsPage')).MembershipProductsPage,
            }),
          },
          {
            path: 'my/instructor-profile',
            handle: h({ roles: INSTRUCTOR_ONLY, crumbs: [{ title: '강사' }, { title: '내 강사 프로필' }] }),
            lazy: async () => ({
              Component: (await import('../pages/instructors/MyInstructorProfilePage')).MyInstructorProfilePage,
            }),
          },
          {
            path: 'my/info',
            handle: h({ roles: ALL_ROLES, crumbs: [{ title: '계정' }, { title: '내 정보' }] }),
            lazy: async () => ({ Component: (await import('../pages/account/MyInfoPage')).MyInfoPage }),
          },
          {
            path: '403',
            handle: h({ crumbs: [{ title: '접근 권한 없음' }] }),
            lazy: async () => ({ Component: (await import('../pages/ForbiddenPage')).ForbiddenPage }),
          },
          {
            path: '*',
            handle: h({ crumbs: [{ title: '페이지 없음' }] }),
            lazy: async () => ({ Component: (await import('../pages/NotFoundPage')).NotFoundPage }),
          },
        ],
      },
    ],
  },
])

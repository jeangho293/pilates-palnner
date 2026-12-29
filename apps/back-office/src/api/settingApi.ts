import { request } from './http'
import type { AttendanceQr, CenterSetting } from './types'

/** 센터 설정·출석 QR (관리자 전용) */
export const settingApi = {
  get: async (): Promise<CenterSetting> => {
    const { data } = await request<{ data: CenterSetting }>({ method: 'GET', url: '/admins/settings' })
    return data
  },
  update: async (body: { cancelDeadlineHours: number }): Promise<void> => {
    await request({ method: 'PUT', url: '/admins/settings', body })
  },
  attendanceQr: async (): Promise<AttendanceQr> => {
    const { data } = await request<{ data: AttendanceQr }>({ method: 'GET', url: '/admins/attendance-qr' })
    return data
  },
}

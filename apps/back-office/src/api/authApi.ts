import { ApiError, isApiError } from './errors'
import { request } from './http'
import type { LoginResult, Me } from './types'

/** core-api 로그인 오류 코드 → 화면 안내용 코드 (이메일 없음·비밀번호 불일치는 같은 안내로 묶는다) */
const LOGIN_ERROR_CODE = {
  STAFF_CANT_LOGIN: 'INVALID_CREDENTIALS',
  STAFF_ROLE_NOT_ALLOWED: 'ACCOUNT_EXITED',
} as const

export const authApi = {
  login: async (body: { email: string; password: string }) => {
    try {
      const { data } = await request<{ data: LoginResult }>({
        method: 'POST',
        url: '/admins/auth/login',
        body,
        auth: false,
        mock: false,
      })
      return data
    } catch (e) {
      const serverCode = isApiError(e) ? e.details?.serverCode : undefined
      if (isApiError(e) && typeof serverCode === 'string' && serverCode in LOGIN_ERROR_CODE) {
        const code = LOGIN_ERROR_CODE[serverCode as keyof typeof LOGIN_ERROR_CODE]
        throw new ApiError(e.status, code, e.message, e.details)
      }
      throw e
    }
  },
  me: async () => {
    const { data } = await request<{ data: Me }>({ method: 'GET', url: '/admins/auth/me', mock: false })
    return data
  },
}

/** 내 정보 (bo-my-info) */
export const accountApi = {
  updateName: (name: string) => request<Me>({ method: 'PUT', url: '/me', body: { name } }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    request<void>({ method: 'POST', url: '/me/password', body }),
}

import { API_ERROR_CODES, ApiError, toApiError, type ApiErrorCode } from './errors'
import { mockRequest } from '../mocks/server'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

export interface RequestConfig {
  method: HttpMethod
  url: string
  params?: object
  body?: unknown
  /** false면 로그인 토큰을 붙이지 않고, 401·403 공통 처리도 하지 않는다 (예: 로그인) */
  auth?: boolean
  /**
   * 이 요청의 mock 사용 여부. 생략하면 전역 설정(VITE_USE_MOCK)을 따른다.
   * core-api 연동이 끝난 엔드포인트는 false로 두어 항상 실제 API를 호출한다.
   */
  mock?: boolean
}

/**
 * core-api 주소. 기본값 '/api'는 Vite 개발 서버 프록시(vite.config.ts)를 거쳐 core-api(3000)로 간다.
 * 연동된 엔드포인트(mock: false)나 VITE_USE_MOCK=false 일 때 이 주소로 실제 요청을 보낸다.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api'
export const USE_MOCK: boolean = import.meta.env.VITE_USE_MOCK !== 'false'

/**
 * core-api가 돌려준 파일 경로(예: `/uploads/instructors/a.png`)를 화면에서 쓸 주소로 바꾼다.
 * 빈 값은 null(기본 아바타), 이미 절대 주소(http·data)면 그대로 쓴다.
 */
export function toFileUrl(path: string | null | undefined): string | null {
  if (!path) return null
  if (/^(https?:|data:|blob:)/.test(path)) return path
  return `${API_BASE_URL.replace(/\/$/, '')}${path}`
}

// ── 토큰 보관 ──────────────────────────────────────────────
const TOKEN_KEY = 'bo.token'

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* 저장 실패 시 이번 탭에서만 유지되지 않음 — 무시 */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* noop */
    }
  },
}

// ── 공통 인증 오류 이벤트 (AuthProvider·레이아웃이 구독) ─────────
type AuthEvent = 'unauthorized' | 'forbidden'
type Listener = (error: ApiError) => void
const listeners: Record<AuthEvent, Set<Listener>> = {
  unauthorized: new Set(),
  forbidden: new Set(),
}

export function onAuthEvent(event: AuthEvent, listener: Listener): () => void {
  listeners[event].add(listener)
  return () => {
    listeners[event].delete(listener)
  }
}

function emit(event: AuthEvent, error: ApiError) {
  listeners[event].forEach((l) => l(error))
}

// ── 요청 ─────────────────────────────────────────────────
interface ErrorBody {
  code?: string
  /** NestJS 기본 오류는 검증 실패 시 message가 배열이다 */
  message?: string | string[]
  details?: Record<string, unknown>
}

const KNOWN_CODES = new Set<string>(API_ERROR_CODES)
const CODE_BY_STATUS: Partial<Record<number, ApiErrorCode>> = {
  400: 'VALIDATION_FAILED',
  404: 'NOT_FOUND',
}
/** 401·403은 공통 처리(로그인 만료·접근 권한 없음 화면)로 이어지므로 코드가 없을 때만 상태로 분류한다 */
const AUTH_CODE_BY_STATUS: Partial<Record<number, ApiErrorCode>> = {
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
}

/**
 * 서버 오류 코드를 화면이 다루는 코드로 맞춘다.
 * 화면이 아는 코드면 그대로, 도메인별 코드(예: STAFF_NOT_FOUND)면 상태 코드로 분류한다.
 * 원래 코드는 ApiError.details.serverCode 에 남긴다.
 */
function toErrorCode(status: number, code?: string): ApiErrorCode {
  if (code && KNOWN_CODES.has(code)) return code as ApiErrorCode
  if (!code && AUTH_CODE_BY_STATUS[status]) return AUTH_CODE_BY_STATUS[status]
  return CODE_BY_STATUS[status] ?? 'UNKNOWN'
}

async function realFetch<T>(config: RequestConfig, token: string | null): Promise<T> {
  const url = new URL(`${API_BASE_URL.replace(/\/$/, '')}${config.url}`, window.location.origin)
  if (config.params) {
    for (const [k, v] of Object.entries(config.params)) {
      // 배열은 같은 키를 반복한다 (?statuses=a&statuses=b)
      for (const item of Array.isArray(v) ? v : [v]) {
        if (item !== undefined && item !== null && item !== '') url.searchParams.append(k, String(item))
      }
    }
  }
  // 파일 업로드(FormData)는 브라우저가 multipart 경계를 담은 Content-Type을 직접 붙인다
  const isForm = config.body instanceof FormData
  const res = await fetch(url, {
    method: config.method,
    headers: {
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: config.body === undefined ? undefined : isForm ? (config.body as FormData) : JSON.stringify(config.body),
  })
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as ErrorBody & { data?: ErrorBody }
    // core-api 예외 필터는 { data: { code, message } } 로 감싸서 보낸다
    const body = json.data ?? json
    const message = Array.isArray(body.message) ? body.message.join('\n') : body.message
    throw new ApiError(
      res.status,
      toErrorCode(res.status, body.code),
      message ?? '요청을 처리하지 못했습니다.',
      { ...body.details, ...(body.code ? { serverCode: body.code } : {}) },
    )
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export async function request<T>(config: RequestConfig): Promise<T> {
  const useAuth = config.auth !== false
  const token = useAuth ? tokenStore.get() : null
  try {
    return (config.mock ?? USE_MOCK)
      ? await mockRequest<T>({ ...config, token })
      : await realFetch<T>(config, token)
  } catch (e) {
    const error = toApiError(e)
    if (useAuth) {
      if (error.status === 401) emit('unauthorized', error)
      else if (error.status === 403 && error.code === 'FORBIDDEN') emit('forbidden', error)
    }
    throw error
  }
}

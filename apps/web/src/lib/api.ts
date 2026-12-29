"use client";

/**
 * 브라우저용 API 클라이언트. /api/* 는 next.config의 rewrites로 core-api에 넘어간다.
 * 고객 토큰은 localStorage에 두고 Authorization 헤더로 보낸다.
 */
const TOKEN_KEY = "plw.token";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (token: string) => {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.dispatchEvent(new Event("plw-auth"));
  },
  clear: () => {
    window.localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event("plw-auth"));
  },
};

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`/api${path}`, {
    method: init.method ?? "GET",
    headers: {
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as { data?: unknown };

  if (!res.ok) {
    const err = (json.data ?? {}) as { code?: string; message?: string | string[] };
    const message = Array.isArray(err.message) ? err.message[0] : err.message;
    // 로그인이 풀렸으면 토큰을 지운다 (다음 화면에서 로그인 안내)
    if (res.status === 401 && token) tokenStore.clear();
    throw new ApiError(res.status, err.code ?? "ERROR", message ?? "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  return json.data as T;
}

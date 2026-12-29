"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { api, tokenStore } from "./api";
import type { Me } from "./types";

function subscribe(cb: () => void) {
  window.addEventListener("plw-auth", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("plw-auth", cb);
    window.removeEventListener("storage", cb);
  };
}

/** 로그인 여부 (토큰 유무). 서버 렌더에서는 null(모름) */
export function useToken() {
  return useSyncExternalStore(subscribe, tokenStore.get, () => undefined);
}

/**
 * 로그인한 고객 정보. status: loading(확인 중) · guest(비로그인) · ready
 */
export function useMe() {
  const token = useToken();
  const [me, setMe] = useState<Me | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!tokenStore.get()) return;
    try {
      setMe(await api<Me>("/customers/me"));
    } catch {
      setMe(null);
    } finally {
      setLoaded(tokenStore.get());
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    api<Me>("/customers/me")
      .then((m) => alive && setMe(m))
      .catch(() => alive && setMe(null))
      .finally(() => alive && setLoaded(token));
    return () => {
      alive = false;
    };
  }, [token]);

  const status: "loading" | "guest" | "ready" =
    token === undefined ? "loading" : !token ? "guest" : loaded !== token ? "loading" : me ? "ready" : "guest";

  return { status, me: token ? me : null, reload, setMe };
}

/** 로그인 화면으로 보내는 주소 (돌아올 곳 포함) */
export const loginHref = (next: string) => `/login?next=${encodeURIComponent(next)}`;

export function logout() {
  tokenStore.clear();
}

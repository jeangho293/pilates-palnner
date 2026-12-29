"use client";

import { tokenStore } from "./api";
import type { LoginResult } from "./types";

/** 로그인 성공 후 — 정보 확인이 필요하면 정보 확인 화면을 거쳐 원래 가려던 곳으로 */
export function afterLogin(result: LoginResult, next: string) {
  tokenStore.set(result.accessToken);
  return result.needsProfile ? `/profile?next=${encodeURIComponent(next)}` : next;
}

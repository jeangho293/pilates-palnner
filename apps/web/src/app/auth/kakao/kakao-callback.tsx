"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { afterLogin } from "@/lib/login-flow";
import type { LoginResult } from "@/lib/types";
import { Loading, safeNext } from "@/components/ui";

export function KakaoCallback() {
  const router = useRouter();
  const sp = useSearchParams();
  const done = useRef(false);

  useEffect(() => {
    // 인가 코드는 한 번만 쓸 수 있다 — 개발 모드에서 effect가 두 번 돌아도 한 번만 보낸다
    if (done.current) return;
    done.current = true;

    const code = sp.get("code");
    const next = safeNext(sp.get("state"));
    if (!code) {
      router.replace(`/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent("카카오 로그인이 취소됐어요. 다시 시도해 주세요.")}`);
      return;
    }

    api<LoginResult>("/customers/auth/kakao", { method: "POST", body: { code, redirectUri: `${window.location.origin}/auth/kakao` } })
      .then((result) => router.replace(afterLogin(result, next)))
      .catch((e: Error) => router.replace(`/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent(e.message)}`));
  }, [router, sp]);

  return <Loading />;
}

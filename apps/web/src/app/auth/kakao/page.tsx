import { Suspense } from "react";
import { Loading, PageShell } from "@/components/ui";
import { KakaoCallback } from "./kakao-callback";

/** 카카오 로그인 콜백 — 인가 코드를 서버에 넘겨 고객 토큰으로 바꾼다 */
export default function KakaoCallbackPage() {
  return (
    <PageShell title="로그인 중">
      <Suspense fallback={<Loading />}>
        <KakaoCallback />
      </Suspense>
    </PageShell>
  );
}

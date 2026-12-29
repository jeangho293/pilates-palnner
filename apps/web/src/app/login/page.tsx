import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading, PageShell } from "@/components/ui";
import { LoginView } from "./login-view";

export const metadata: Metadata = { title: "로그인" };

/** 카카오 로그인 (web-login) */
export default function LoginPage() {
  return (
    <PageShell title="로그인">
      <Suspense fallback={<Loading />}>
        <LoginView />
      </Suspense>
    </PageShell>
  );
}

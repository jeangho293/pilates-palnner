import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading, PageShell } from "@/components/ui";
import { ProfileSetup } from "./profile-setup";

export const metadata: Metadata = { title: "정보 확인" };

/** 첫 로그인 정보 확인 (web-profile-setup) */
export default function ProfilePage() {
  return (
    <PageShell title="정보 확인">
      <Suspense fallback={<Loading />}>
        <ProfileSetup />
      </Suspense>
    </PageShell>
  );
}

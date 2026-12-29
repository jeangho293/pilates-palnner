"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMe } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";
import { Loading, LoginRequired, safeNext } from "@/components/ui";

export function ProfileSetup() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { status, me } = useMe();

  if (status === "loading") return <Loading />;
  if (status === "guest" || !me) return <LoginRequired next={`/profile?next=${encodeURIComponent(next)}`} message="정보를 확인하려면 먼저 로그인해 주세요." />;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <b>센터가 연락드릴 정보를 확인해 주세요</b>
        <p className="text-sm text-muted">카카오에서 받은 이름이에요. 다르면 고쳐 주세요.</p>
      </div>
      <ProfileForm me={me} submitText="확인하고 계속" onSaved={() => router.replace(next)} />
    </div>
  );
}

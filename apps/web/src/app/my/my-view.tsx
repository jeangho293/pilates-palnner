"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { logout, useMe } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";
import { ConfirmDialog, Loading, LoginRequired } from "@/components/ui";

export function MyView() {
  const router = useRouter();
  const { status, me, setMe } = useMe();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (status === "loading") return <Loading />;
  if (status === "guest" || !me) return <LoginRequired next="/my" message="로그인하고 상담 신청 현황을 확인하세요." />;

  return (
    <div className="flex flex-col gap-5">
      {editing || me.needsProfile ? (
        <div className="card p-5">
          <ProfileForm
            me={me}
            submitText="저장"
            onSaved={(updated) => {
              setMe(updated);
              setEditing(false);
              setSaved(true);
            }}
          />
          {!me.needsProfile && (
            <button type="button" className="btn-outline btn-sm mt-3 w-full" onClick={() => setEditing(false)}>
              취소
            </button>
          )}
        </div>
      ) : (
        <div className="card flex items-center gap-4 p-5">
          <span aria-hidden className="grid size-12 place-items-center rounded-full bg-brand-soft font-serif text-lg text-brand-strong">
            {me.name.slice(0, 1)}
          </span>
          <div className="flex-1">
            <b>{me.name}</b>
            <p className="text-sm text-muted">{me.phoneNumber} · 카카오 로그인</p>
          </div>
          <button type="button" className="btn-outline btn-sm" onClick={() => setEditing(true)}>
            수정
          </button>
        </div>
      )}
      {saved && (
        <p role="status" className="text-sm text-success">
          저장했어요.
        </p>
      )}

      <ul className="card divide-y divide-line">
        <li>
          <Link href="/my/consultation" className="flex items-center px-5 py-4">
            <span className="flex-1">내 상담 신청</span>
            <span aria-hidden>›</span>
          </Link>
        </li>
        <li className="flex items-center px-5 py-4 text-muted">
          <span className="flex-1">내 회원권 · 내 예약</span>
          <span className="badge">곧 열려요</span>
        </li>
        <li>
          <button type="button" className="w-full px-5 py-4 text-left" onClick={() => setConfirmLogout(true)}>
            로그아웃
          </button>
        </li>
      </ul>

      <ConfirmDialog
        open={confirmLogout}
        title="로그아웃할까요?"
        confirmText="로그아웃"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          logout();
          router.push("/");
        }}
      />
    </div>
  );
}

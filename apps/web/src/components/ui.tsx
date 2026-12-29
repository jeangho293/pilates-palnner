"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/** 확인 다이얼로그 — 되돌릴 수 없는 동작(제출·로그아웃) 전에 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmText,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmText: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <button type="button" aria-label="닫기" className="absolute inset-0 bg-black/35" onClick={onCancel} />
      <div className="relative flex w-full max-w-sm flex-col gap-3 rounded-card bg-surface p-6">
        <h2 id="confirm-title" className="text-lg font-semibold">
          {title}
        </h2>
        {children && <div className="text-sm text-muted">{children}</div>}
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" className="btn-outline btn-sm" onClick={onCancel}>
            취소
          </button>
          <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={onConfirm}>
            {busy ? "처리 중…" : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PageShell({ title, children, narrow = true }: { title: string; children: ReactNode; narrow?: boolean }) {
  return (
    <div className={`mx-auto flex w-full flex-col gap-5 px-4 py-6 md:py-12 ${narrow ? "max-w-[480px]" : "max-w-[1120px] md:px-8"}`}>
      <h1 className="font-serif text-2xl font-bold">{title}</h1>
      {children}
    </div>
  );
}

export function LoginRequired({ next, message }: { next: string; message: string }) {
  return (
    <div className="card flex flex-col gap-3 p-6 text-center">
      <b>로그인이 필요해요</b>
      <p className="text-sm text-muted">{message}</p>
      <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-primary">
        카카오로 로그인
      </Link>
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="불러오는 중">
      <div className="h-24 animate-pulse rounded-card bg-surface-2" />
      <div className="h-12 animate-pulse rounded-md bg-surface-2" />
    </div>
  );
}

/** 로그인 뒤 돌아갈 주소 — 외부 주소로 튀지 않게 / 로 시작하는 내부 경로만 */
export function safeNext(next: string | null | undefined, fallback = "/") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

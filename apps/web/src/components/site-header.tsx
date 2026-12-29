"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { loginHref, logout, useMe } from "@/lib/auth";

const NAV = [
  { href: "/", label: "센터 소개" },
  { href: "/instructors", label: "강사" },
  { href: "/schedule", label: "시간표" },
];

/** 상단 바 — PC는 메뉴·로그인·체험 신청, 모바일은 로고와 메뉴(☰) */
export function SiteHeader() {
  const pathname = usePathname();
  const { status, me } = useMe();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
      <div className="container-page flex h-14 items-center gap-6 md:h-16">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span aria-hidden className="grid size-7 place-items-center rounded-sm bg-brand text-sm text-white">P</span>
          필라테스 플래너
        </Link>
        <nav className="hidden gap-1 md:flex" aria-label="주 메뉴">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`rounded-sm px-3 py-2 text-[15px] ${isActive(n.href) ? "bg-surface-2 font-semibold" : "text-muted hover:text-ink"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          {status === "ready" && me ? (
            <>
              <Link href="/my" className="btn-outline btn-sm">
                {me.name}님
              </Link>
            </>
          ) : status === "guest" ? (
            <Link href={loginHref(pathname)} className="btn-outline btn-sm">
              로그인
            </Link>
          ) : null}
          <Link href="/apply" className="btn-primary btn-sm">
            체험 수업 신청
          </Link>
        </div>
        <button type="button" className="ml-auto grid size-10 place-items-center rounded-sm border border-line md:hidden" aria-label="메뉴 열기" onClick={() => setOpen(true)}>
          ☰
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="메뉴">
          <button type="button" aria-label="메뉴 닫기" className="absolute inset-0 bg-black/35" onClick={() => setOpen(false)} />
          <aside className="absolute right-0 top-0 flex h-full w-[80%] max-w-[320px] flex-col gap-2 bg-surface p-5">
            <div className="mb-2 flex items-center">
              <span className="text-lg font-semibold">메뉴</span>
              <button type="button" className="ml-auto grid size-10 place-items-center rounded-sm border border-line" aria-label="메뉴 닫기" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-md px-3 py-3 hover:bg-surface-2">
                {n.label}
              </Link>
            ))}
            <Link href="/apply" onClick={() => setOpen(false)} className="btn-primary mt-2">
              체험 수업 신청
            </Link>
            <div className="mt-4 text-xs text-muted">계정</div>
            {status === "ready" ? (
              <>
                <Link href="/my/consultation" onClick={() => setOpen(false)} className="rounded-md px-3 py-3 hover:bg-surface-2">
                  내 상담 신청
                </Link>
                <Link href="/my" onClick={() => setOpen(false)} className="rounded-md px-3 py-3 hover:bg-surface-2">
                  마이페이지
                </Link>
                <button
                  type="button"
                  className="rounded-md px-3 py-3 text-left hover:bg-surface-2"
                  onClick={() => {
                    logout();
                    setOpen(false);
                  }}
                >
                  로그아웃
                </button>
              </>
            ) : (
              <Link href={loginHref(pathname)} onClick={() => setOpen(false)} className="rounded-md px-3 py-3 hover:bg-surface-2">
                카카오로 로그인
              </Link>
            )}
          </aside>
        </div>
      )}
    </header>
  );
}

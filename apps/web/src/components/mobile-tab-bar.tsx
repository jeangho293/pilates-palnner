"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "홈", icon: "⌂" },
  { href: "/instructors", label: "강사", icon: "☺" },
  { href: "/schedule", label: "시간표", icon: "▦" },
  { href: "/my", label: "내 정보", icon: "◉" },
];

/** 모바일 하단 탭 (PC에서는 숨김) */
export function MobileTabBar() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav aria-label="하단 메뉴" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-4">
        {TABS.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              aria-current={isActive(t.href) ? "page" : undefined}
              className={`flex h-14 flex-col items-center justify-center gap-0.5 text-xs ${isActive(t.href) ? "font-semibold text-brand-strong" : "text-muted"}`}
            >
              <span aria-hidden className="text-base leading-none">
                {t.icon}
              </span>
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

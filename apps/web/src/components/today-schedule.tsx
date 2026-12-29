"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { addDays, seatLabel, time, ymd } from "@/lib/format";
import type { PublicSession } from "@/lib/types";

/** 랜딩의 오늘·내일 시간표 미리보기 — 남은 자리가 자주 바뀌어 브라우저에서 바로 불러온다 */
export function TodaySchedule() {
  const [day, setDay] = useState<0 | 1>(0);
  const [sessions, setSessions] = useState<PublicSession[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const today = new Date();
    api<{ sessions: PublicSession[] }>(`/public/class-sessions?from=${ymd(today)}&to=${ymd(addDays(today, 1))}`)
      .then((r) => setSessions(r.sessions))
      .catch(() => setError(true));
  }, []);

  const target = ymd(addDays(new Date(), day));
  const list = (sessions ?? []).filter((s) => s.startedOn.startsWith(target) && s.status !== "finished");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2" role="tablist" aria-label="날짜">
        {(["오늘", "내일"] as const).map((label, i) => (
          <button key={label} type="button" role="tab" aria-selected={day === i} className={`chip ${day === i ? "chip-active" : ""}`} onClick={() => setDay(i as 0 | 1)}>
            {label}
          </button>
        ))}
      </div>
      {error ? (
        <p className="py-6 text-center text-sm text-muted">시간표를 불러오지 못했어요.</p>
      ) : sessions === null ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-md bg-surface-2" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{day === 0 ? "오늘" : "내일"}은 남은 수업이 없어요.</p>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((s) => (
            <li key={s.id}>
              <Link href={`/schedule?date=${target}`} className="flex items-center gap-3 py-3">
                <b className="w-12 tabular-nums">{time(s.startedOn)}</b>
                <span className="flex-1">
                  {s.title} <span className="text-muted">· {s.instructor.name}</span>
                </span>
                <span className="badge">{seatLabel(s)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { addDays, CLASS_TYPE_LABEL, mondayOf, parseDateTime, seatLabel, time, weekdayOf, ymd } from "@/lib/format";
import type { ClassType, PublicSession } from "@/lib/types";

export function ScheduleView() {
  const router = useRouter();
  const sp = useSearchParams();
  const today = useMemo(() => new Date(), []);
  const initialDate = sp.get("date") ? parseDateTime(sp.get("date")!) : today;
  const [weekStart, setWeekStart] = useState(() => mondayOf(initialDate));
  const [day, setDay] = useState(() => ymd(initialDate));
  const [classType, setClassType] = useState<ClassType | "">("");
  const [instructorId, setInstructorId] = useState(sp.get("instructorId") ?? "");
  // 불러온 주(key)와 결과를 함께 둔다 — 주를 바꾸면 key가 달라져 자연히 '불러오는 중'이 된다
  const [loaded, setLoaded] = useState<{ key: string; sessions?: PublicSession[]; error?: string } | null>(null);
  const [selected, setSelected] = useState<PublicSession | null>(null);

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const from = ymd(weekStart);
  const to = ymd(addDays(weekStart, 6));

  const rangeKey = `${from}~${to}`;
  useEffect(() => {
    let alive = true;
    api<{ sessions: PublicSession[] }>(`/public/class-sessions?from=${from}&to=${to}`)
      .then((r) => alive && setLoaded({ key: `${from}~${to}`, sessions: r.sessions }))
      .catch((e: Error) => alive && setLoaded({ key: `${from}~${to}`, error: e.message }));
    return () => {
      alive = false;
    };
  }, [from, to]);
  const current = loaded?.key === rangeKey ? loaded : null;
  const sessions = current?.sessions ?? null;
  const error = current?.error ?? null;

  const instructors = useMemo(() => {
    const map = new Map<number, string>();
    (sessions ?? []).forEach((s) => map.set(s.instructor.id, s.instructor.name));
    return [...map].map(([id, name]) => ({ id, name }));
  }, [sessions]);
  const filtered = (sessions ?? []).filter((s) => (!classType || s.classType === classType) && (!instructorId || String(s.instructor.id) === instructorId));
  const ofDay = (d: string) => filtered.filter((s) => s.startedOn.startsWith(d));
  const moveWeek = (n: number) => {
    const next = addDays(weekStart, n * 7);
    setWeekStart(next);
    setDay(ymd(n === 0 ? today : next));
  };
  const hours = [...new Set(filtered.map((s) => time(s.startedOn)))].sort();

  return (
    <div className="container-page flex flex-col gap-4 py-6 md:py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-2xl font-bold md:text-3xl">시간표</h1>
        <div className="flex items-center gap-2 md:ml-4">
          <button type="button" className="chip" aria-label="지난주" onClick={() => moveWeek(-1)}>
            ‹
          </button>
          <b className="tabular-nums">
            {weekStart.getMonth() + 1}월 {weekStart.getDate()}일 – {addDays(weekStart, 6).getMonth() + 1}월 {addDays(weekStart, 6).getDate()}일
          </b>
          <button type="button" className="chip" aria-label="다음 주" onClick={() => moveWeek(1)}>
            ›
          </button>
          <button type="button" className="chip" onClick={() => moveWeek(0)}>
            이번 주
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {([["", "전체"], ["group", "그룹 수업"], ["private", "개인 수업"]] as const).map(([v, label]) => (
          <button key={v} type="button" aria-pressed={classType === v} className={`chip ${classType === v ? "chip-active" : ""}`} onClick={() => setClassType(v)}>
            {label}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm">
          <span className="sr-only">강사</span>
          <select className="input h-9 w-36 py-0" value={instructorId} onChange={(e) => setInstructorId(e.target.value)}>
            <option value="">강사 전체</option>
            {instructors.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* 모바일: 요일 선택 + 하루 목록 */}
      <div className="md:hidden">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2" role="tablist" aria-label="요일">
          {days.map((d) => {
            const key = ymd(d);
            return (
              <button key={key} type="button" role="tab" aria-selected={day === key} className={`chip shrink-0 ${day === key ? "chip-active" : ""}`} onClick={() => setDay(key)}>
                {weekdayOf(d)} {d.getMonth() + 1}/{d.getDate()}
              </button>
            );
          })}
        </div>
        <SessionState sessions={sessions} error={error}>
          {ofDay(day).length === 0 ? (
            <p className="py-12 text-center text-muted">{filtered.length === 0 && (classType || instructorId) ? "조건에 맞는 수업이 없어요." : "이날은 수업이 없어요."}</p>
          ) : (
            <ul className="divide-y divide-line">
              {ofDay(day).map((s) => (
                <li key={s.id}>
                  <button type="button" disabled={s.status === "canceled"} onClick={() => setSelected(s)} className="flex w-full items-center gap-3 py-3 text-left disabled:opacity-50">
                    <b className="w-12 tabular-nums">{time(s.startedOn)}</b>
                    <span className="flex-1">
                      {s.title}
                      <span className="block text-sm text-muted">
                        {s.instructor.name} · {CLASS_TYPE_LABEL[s.classType]}
                      </span>
                    </span>
                    <span className="badge">{seatLabel(s)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SessionState>
      </div>

      {/* PC: 주간 표 */}
      <div className="hidden md:block">
        <SessionState sessions={sessions} error={error}>
          {filtered.length === 0 ? (
            <p className="py-16 text-center text-muted">{classType || instructorId ? "조건에 맞는 수업이 없어요." : "이번 주에는 수업이 없어요."}</p>
          ) : (
            <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] overflow-hidden rounded-card border border-line bg-surface text-sm">
              <div className="border-b border-r border-line bg-surface-2" />
              {days.map((d) => (
                <div key={ymd(d)} className={`border-b border-r border-line bg-surface-2 p-2 text-center font-semibold last:border-r-0 ${ymd(d) === ymd(today) ? "text-brand-strong" : ""}`}>
                  {weekdayOf(d)} {d.getMonth() + 1}/{d.getDate()}
                </div>
              ))}
              {hours.map((h) => (
                <Row key={h} hour={h} days={days} sessions={filtered} onSelect={setSelected} />
              ))}
            </div>
          )}
        </SessionState>
      </div>

      <p className="text-sm text-muted">남은 자리는 정원에서 이미 배정된 인원을 뺀 수예요. 체험 수업 일정은 상담 후 센터가 정해 드려요.</p>

      {selected && (
        <div className="fixed inset-0 z-40 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-labelledby="session-title">
          <button type="button" aria-label="닫기" className="absolute inset-0 bg-black/35" onClick={() => setSelected(null)} />
          <div className="relative flex w-full flex-col gap-3 rounded-t-card bg-surface p-6 md:max-w-md md:rounded-card">
            <h2 id="session-title" className="text-xl font-semibold">
              {selected.title}
            </h2>
            <p className="text-muted">
              {parseDateTime(selected.startedOn).getMonth() + 1}월 {parseDateTime(selected.startedOn).getDate()}일({weekdayOf(parseDateTime(selected.startedOn))}) {time(selected.startedOn)}–{time(selected.endedOn)}
              <br />
              {selected.instructor.name} · {CLASS_TYPE_LABEL[selected.classType]} · {seatLabel(selected)} / 정원 {selected.capacity}
            </p>
            <p className="text-sm text-muted">수업 예약은 회원권이 생기면 할 수 있어요 (곧 열려요).</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href={`/instructors/${selected.instructor.id}`} className="btn-outline flex-1">
                강사 소개
              </Link>
              <button
                type="button"
                className="btn-primary flex-1"
                onClick={() => router.push(`/apply?slot=${encodeURIComponent(`${weekdayOf(parseDateTime(selected.startedOn))} ${time(selected.startedOn)}`)}`)}
              >
                이 시간대로 체험 신청
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ hour, days, sessions, onSelect }: { hour: string; days: Date[]; sessions: PublicSession[]; onSelect: (s: PublicSession) => void }) {
  return (
    <>
      <div className="border-b border-r border-line p-2 text-right text-muted tabular-nums">{hour}</div>
      {days.map((d) => {
        const list = sessions.filter((s) => s.startedOn.startsWith(ymd(d)) && time(s.startedOn) === hour);
        return (
          <div key={ymd(d)} className="flex min-h-20 flex-col gap-1 border-b border-r border-line p-1.5 last:border-r-0">
            {list.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={s.status === "canceled"}
                onClick={() => onSelect(s)}
                className="rounded-sm border border-line bg-surface p-2 text-left hover:border-brand disabled:opacity-50"
              >
                <b className="block">{s.title}</b>
                <span className="block text-xs text-muted">
                  {s.instructor.name} · {s.classType === "group" ? "그룹" : "개인"}
                </span>
                <span className="badge mt-1">{seatLabel(s)}</span>
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}

function SessionState({ sessions, error, children }: { sessions: PublicSession[] | null; error: string | null; children: React.ReactNode }) {
  if (error) return <p className="py-12 text-center text-danger">시간표를 불러오지 못했어요. {error}</p>;
  if (!sessions)
    return (
      <div className="flex flex-col gap-2 py-4" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-md bg-surface-2" />
        ))}
      </div>
    );
  return <>{children}</>;
}

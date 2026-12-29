import type { Metadata } from "next";
import { Suspense } from "react";
import { ScheduleView } from "./schedule-view";

export const metadata: Metadata = { title: "시간표" };

/** 시간표 (web-schedule · web-schedule-desktop) — 남은 자리가 자주 바뀌어 브라우저에서 불러온다 */
export default function SchedulePage() {
  return (
    <Suspense fallback={<div className="container-page py-12 text-muted">시간표를 불러오는 중…</div>}>
      <ScheduleView />
    </Suspense>
  );
}

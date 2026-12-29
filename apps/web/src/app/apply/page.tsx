import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading, PageShell } from "@/components/ui";
import { ApplyView } from "./apply-view";

export const metadata: Metadata = { title: "체험 수업 신청" };

/** 체험·상담 신청 (web-trial-apply) */
export default function ApplyPage() {
  return (
    <PageShell title="체험 수업 신청">
      <Suspense fallback={<Loading />}>
        <ApplyView />
      </Suspense>
    </PageShell>
  );
}

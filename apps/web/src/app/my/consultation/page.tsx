import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading, PageShell } from "@/components/ui";
import { ConsultationView } from "./consultation-view";

export const metadata: Metadata = { title: "내 상담 신청" };

/** 내 상담 신청 (web-my-consultation) */
export default function MyConsultationPage() {
  return (
    <PageShell title="내 상담 신청">
      <Suspense fallback={<Loading />}>
        <ConsultationView />
      </Suspense>
    </PageShell>
  );
}

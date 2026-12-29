import type { Metadata } from "next";
import { PageShell } from "@/components/ui";
import { MyView } from "./my-view";

export const metadata: Metadata = { title: "내 정보" };

/** 마이페이지 (web-my) */
export default function MyPage() {
  return (
    <PageShell title="내 정보">
      <MyView />
    </PageShell>
  );
}

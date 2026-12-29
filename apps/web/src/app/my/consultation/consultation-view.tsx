"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { CENTER } from "@/lib/center";
import { dateLabel, DESIRED_CLASS_TYPE_LABEL, LEAD_SOURCE_LABEL, STAGE_STEPS, time } from "@/lib/format";
import type { MyConsultation } from "@/lib/types";
import { Loading, LoginRequired } from "@/components/ui";

export function ConsultationView() {
  const applied = useSearchParams().get("applied") === "1";
  const { status } = useMe();
  const [c, setC] = useState<MyConsultation | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "ready") return;
    api<{ consultation: MyConsultation | null }>("/customers/me/consultations/current")
      .then((r) => setC(r.consultation))
      .catch((e: Error) => setError(e.message));
  }, [status]);

  if (status === "loading" || (status === "ready" && c === undefined && !error)) return <Loading />;
  if (status === "guest") return <LoginRequired next="/my/consultation" message="로그인하고 상담 신청 현황을 확인하세요." />;
  if (error) return <p className="text-danger">{error}</p>;

  if (!c) {
    return (
      <div className="py-12 text-center text-muted">
        아직 상담 신청이 없어요.
        <div className="mt-4">
          <Link href="/apply" className="btn-primary">
            체험 수업 신청
          </Link>
        </div>
      </div>
    );
  }

  const step = STAGE_STEPS.findIndex((s) => s.stage === c.stage);

  return (
    <div className="flex flex-col gap-5">
      {applied && c.stage === "applied" && (
        <p role="status" className="card bg-sub-soft p-4 text-sm">
          신청했어요! 센터가 하루 안에 연락드릴게요.
        </p>
      )}

      {c.stage === "dropped" ? (
        <div className="card flex flex-col gap-3 p-5">
          <b>상담이 종료됐어요</b>
          <p className="text-sm text-muted">언제든 다시 신청할 수 있어요.</p>
          <Link href="/apply" className="btn-primary">
            다시 신청하기
          </Link>
        </div>
      ) : (
        <ol className="grid grid-cols-5 gap-1" aria-label="진행 단계">
          {STAGE_STEPS.map((s, i) => (
            <li key={s.stage} className="flex flex-col items-center gap-1" aria-current={i === step ? "step" : undefined}>
              <span className={`h-1.5 w-full rounded-full ${i <= step ? "bg-brand-strong" : "bg-surface-2"}`} />
              <span className={`text-center text-[11px] ${i === step ? "font-semibold text-ink" : "text-muted"}`}>
                {s.label}
                {i === step && <span className="sr-only"> (현재 단계)</span>}
              </span>
            </li>
          ))}
        </ol>
      )}

      {c.stage === "applied" && (
        <div className="card p-5">
          <b>신청을 받았어요</b>
          <p className="text-sm text-muted">센터가 하루 안에 등록하신 번호로 연락드려요.</p>
        </div>
      )}
      {c.stage === "contacted" && (
        <div className="card p-5">
          <b>센터와 상담했어요</b>
          <p className="text-sm text-muted">체험 수업 일정이 정해지면 여기에서 볼 수 있어요.</p>
        </div>
      )}

      {c.trialSession && (
        <div className="card flex flex-col gap-2 p-5">
          <span className="badge self-start">체험 수업 일정</span>
          <b className="text-xl">
            {dateLabel(c.trialSession.startedOn)} {time(c.trialSession.startedOn)}
          </b>
          <p className="text-sm text-muted">
            {c.trialSession.title} · {c.trialSession.instructorName} 강사 · {time(c.trialSession.startedOn)}–{time(c.trialSession.endedOn)}
          </p>
          <div className="mt-2 flex gap-2">
            <Link href={`/instructors/${c.trialSession.instructorId}`} className="btn-outline btn-sm flex-1">
              강사 소개
            </Link>
            <a href={CENTER.mapUrl} target="_blank" rel="noreferrer" className="btn-outline btn-sm flex-1">
              오시는 길
            </a>
          </div>
          <p className="text-xs text-muted">일정을 바꾸고 싶으면 센터에 연락해 주세요.</p>
        </div>
      )}

      <div className="card p-5">
        <b>신청 내용</b>
        <dl className="mt-2 grid grid-cols-[110px_1fr] gap-y-1 text-sm">
          <dt className="text-muted">희망 수업 종류</dt>
          <dd>{DESIRED_CLASS_TYPE_LABEL[c.desiredClassType]}</dd>
          <dt className="text-muted">희망 시간대</dt>
          <dd>{c.desiredTimeSlot ?? "-"}</dd>
          <dt className="text-muted">알게 된 경로</dt>
          <dd>{LEAD_SOURCE_LABEL[c.leadSource]}</dd>
          {c.inquiry && (
            <>
              <dt className="text-muted">문의 내용</dt>
              <dd className="whitespace-pre-line">{c.inquiry}</dd>
            </>
          )}
          <dt className="text-muted">신청일</dt>
          <dd>{c.createdAt.slice(0, 10)}</dd>
        </dl>
      </div>

      <a href={`tel:${CENTER.phone}`} className="btn-outline">
        센터에 전화하기
      </a>
    </div>
  );
}

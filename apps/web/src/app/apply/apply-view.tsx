"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { DESIRED_CLASS_TYPE_LABEL, LEAD_SOURCE_LABEL } from "@/lib/format";
import type { DesiredClassType, LeadSource, MyConsultation } from "@/lib/types";
import { ConfirmDialog, Loading, LoginRequired } from "@/components/ui";

const SLOTS = ["평일 오전", "평일 점심", "평일 저녁", "주말"];

export function ApplyView() {
  const router = useRouter();
  const sp = useSearchParams();
  const { status, me } = useMe();
  const [current, setCurrent] = useState<MyConsultation | null | undefined>(undefined);
  const [classType, setClassType] = useState<DesiredClassType | "">("");
  const [slot, setSlot] = useState(sp.get("slot") ?? "");
  const [leadSource, setLeadSource] = useState<LeadSource | "">("");
  const [inquiry, setInquiry] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  // 정보 확인 전이면 정보 확인 화면을 거쳐 다시 이 화면으로
  useEffect(() => {
    if (status === "ready" && me?.needsProfile) router.replace(`/profile?next=${encodeURIComponent("/apply")}`);
  }, [status, me, router]);

  useEffect(() => {
    if (status !== "ready" || me?.needsProfile) return;
    api<{ consultation: MyConsultation | null }>("/customers/me/consultations/current")
      .then((r) => setCurrent(r.consultation))
      .catch(() => setCurrent(null));
  }, [status, me]);

  if (status === "loading" || (status === "ready" && (me?.needsProfile || current === undefined))) return <Loading />;
  if (status === "guest" || !me) return <LoginRequired next="/apply" message="신청은 카카오로 로그인한 뒤 할 수 있어요. 센터·강사·시간표는 로그인 없이 볼 수 있어요." />;

  if (current?.inProgress) {
    return (
      <div className="card flex flex-col gap-3 p-6">
        <b>진행 중인 상담 신청이 있어요</b>
        <p className="text-sm text-muted">한 번에 하나의 신청만 진행할 수 있어요. 센터가 곧 연락드릴게요.</p>
        <Link href="/my/consultation" className="btn-primary">
          내 상담 신청 보기
        </Link>
      </div>
    );
  }

  const validate = () => {
    const next: Record<string, string> = {};
    if (!classType) next.classType = "희망 수업 종류를 골라 주세요.";
    if (!slot.trim()) next.slot = "희망 시간대를 알려 주세요.";
    if (!leadSource) next.leadSource = "센터를 알게 된 경로를 골라 주세요.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setBusy(true);
    try {
      await api("/customers/me/consultations", {
        method: "POST",
        body: { desiredClassType: classType, desiredTimeSlot: slot.trim(), leadSource, inquiry: inquiry.trim() || undefined },
      });
      router.push("/my/consultation?applied=1");
    } catch (e) {
      setConfirm(false);
      if (e instanceof ApiError && e.code === "CONSULTATION_IN_PROGRESS") {
        setCurrent({ inProgress: true } as MyConsultation);
      } else {
        setErrors({ form: (e as Error).message });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (validate()) setConfirm(true);
      }}
    >
      <div className="card flex items-center gap-3 p-4">
        <div className="flex-1">
          <b>{me.name}</b>
          <p className="text-sm text-muted">{me.phoneNumber}</p>
        </div>
        <Link href="/my" className="btn-outline btn-sm">
          변경
        </Link>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-2">희망 수업 종류</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DESIRED_CLASS_TYPE_LABEL) as DesiredClassType[]).map((v) => (
            <button key={v} type="button" aria-pressed={classType === v} className={`chip ${classType === v ? "chip-active" : ""}`} onClick={() => setClassType(v)}>
              {DESIRED_CLASS_TYPE_LABEL[v]}
            </button>
          ))}
        </div>
        {errors.classType && <span className="field-error">{errors.classType}</span>}
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="slot" className="label">
          희망 시간대
        </label>
        <div className="flex flex-wrap gap-2">
          {SLOTS.map((s) => (
            <button key={s} type="button" aria-pressed={slot === s} className={`chip ${slot === s ? "chip-active" : ""}`} onClick={() => setSlot(s)}>
              {s}
            </button>
          ))}
        </div>
        <input id="slot" className="input" value={slot} onChange={(e) => setSlot(e.target.value)} placeholder="직접 입력 (예: 화·목 19시 이후)" maxLength={100} aria-invalid={!!errors.slot} />
        {errors.slot && <span className="field-error">{errors.slot}</span>}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="lead" className="label">
          센터를 어떻게 알게 되셨나요?
        </label>
        <select id="lead" className="input" value={leadSource} onChange={(e) => setLeadSource(e.target.value as LeadSource)} aria-invalid={!!errors.leadSource}>
          <option value="">선택해 주세요</option>
          {(Object.keys(LEAD_SOURCE_LABEL) as LeadSource[]).map((v) => (
            <option key={v} value={v}>
              {LEAD_SOURCE_LABEL[v]}
            </option>
          ))}
        </select>
        {errors.leadSource && <span className="field-error">{errors.leadSource}</span>}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="inquiry" className="label">
          문의 내용 <span className="font-normal text-muted">(선택)</span>
        </label>
        <textarea
          id="inquiry"
          className="input h-auto min-h-28 py-3"
          value={inquiry}
          onChange={(e) => setInquiry(e.target.value)}
          maxLength={2000}
          placeholder="허리 통증이 있어요, 주차가 되나요? 등"
        />
      </div>

      {errors.form && (
        <p role="alert" className="text-sm text-danger">
          {errors.form}
        </p>
      )}
      <button type="submit" className="btn-primary">
        신청하기
      </button>

      <ConfirmDialog open={confirm} title="상담을 신청할까요?" confirmText="신청" busy={busy} onCancel={() => setConfirm(false)} onConfirm={() => void submit()}>
        센터가 {me.phoneNumber}로 연락드려요. 체험 수업 일정은 상담 후 센터가 정해 드려요.
      </ConfirmDialog>
    </form>
  );
}

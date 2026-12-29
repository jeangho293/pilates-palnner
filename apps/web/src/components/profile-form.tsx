"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Me } from "@/lib/types";

const PHONE = /^01\d-?\d{3,4}-?\d{4}$/;

/** 이름·휴대폰·개인정보 동의 폼 — 첫 로그인 정보 확인과 마이페이지 수정이 함께 쓴다 */
export function ProfileForm({ me, submitText, onSaved }: { me: Me; submitText: string; onSaved: (me: Me) => void }) {
  const needsAgree = !me.privacyAgreedOn;
  const [name, setName] = useState(me.name);
  const [phone, setPhone] = useState(me.phoneNumber ?? "");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "이름을 입력해 주세요.";
    if (!PHONE.test(phone.trim())) next.phone = "010-0000-0000 형식으로 입력해 주세요.";
    if (needsAgree && !agree) next.agree = "개인정보 수집·이용에 동의해 주세요.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      onSaved(await api<Me>("/customers/me", { method: "PUT", body: { name: name.trim(), phoneNumber: phone.trim(), agreePrivacy: needsAgree ? agree : undefined } }));
    } catch (e) {
      setErrors({ form: e instanceof ApiError ? e.message : "저장하지 못했어요." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label className="flex flex-col gap-1">
        <span className="label">이름</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={30} aria-invalid={!!errors.name} autoComplete="name" />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </label>
      <label className="flex flex-col gap-1">
        <span className="label">휴대폰 번호</span>
        <input
          className="input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          placeholder="010-0000-0000"
          aria-invalid={!!errors.phone}
          autoComplete="tel"
        />
        {errors.phone ? <span className="field-error">{errors.phone}</span> : <span className="text-xs text-muted">본인과 센터 직원만 볼 수 있어요.</span>}
      </label>
      {needsAgree && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <input id="agree" type="checkbox" className="size-5 accent-[var(--color-brand-strong)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} aria-invalid={!!errors.agree} />
            <label htmlFor="agree" className="flex-1 text-sm">
              (필수) 개인정보 수집·이용 동의
            </label>
            <button type="button" className="text-xs text-muted underline" onClick={() => setShowPolicy((v) => !v)}>
              {showPolicy ? "닫기" : "보기"}
            </button>
          </div>
          {showPolicy && (
            <p className="rounded-md bg-surface-2 p-3 text-xs text-muted">
              수집 항목: 이름, 휴대폰 번호 · 이용 목적: 체험 수업·상담 연락과 수업 안내 · 보관 기간: 탈퇴 시까지
            </p>
          )}
          {errors.agree && <span className="field-error">{errors.agree}</span>}
        </div>
      )}
      {errors.form && (
        <p role="alert" className="text-sm text-danger">
          {errors.form}
        </p>
      )}
      <button type="submit" className="btn-primary" disabled={busy}>
        {busy ? "저장 중…" : submitText}
      </button>
    </form>
  );
}

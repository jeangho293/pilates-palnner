"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { afterLogin } from "@/lib/login-flow";
import type { LoginResult } from "@/lib/types";
import { Loading, safeNext } from "@/components/ui";

export function LoginView() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = safeNext(sp.get("next"));
  const [config, setConfig] = useState<{ kakao: boolean; devLogin: boolean } | null>(null);
  const [error, setError] = useState<string | null>(sp.get("error"));
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState("");

  useEffect(() => {
    api<{ kakao: boolean; devLogin: boolean }>("/customers/auth/config")
      .then(setConfig)
      .catch((e: Error) => setError(e.message));
  }, []);

  const kakao = async () => {
    setBusy(true);
    try {
      const redirectUri = `${window.location.origin}/auth/kakao`;
      const { url } = await api<{ url: string }>(`/customers/auth/kakao/authorize-url?redirectUri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(next)}`);
      window.location.href = url;
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const devLogin = async (loginKey: string) => {
    if (!loginKey.trim()) {
      setError("로그인할 이름을 입력해 주세요.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await api<LoginResult>("/customers/auth/dev-login", { method: "POST", body: { key: loginKey.trim(), name: loginKey.trim() } });
      router.replace(afterLogin(result, next));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  if (!config && !error) return <Loading />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <span aria-hidden className="grid size-16 place-items-center rounded-card bg-brand-soft font-serif text-2xl text-brand-strong">
          P
        </span>
        <h2 className="text-xl font-semibold">
          체험 수업 신청은
          <br />
          로그인 후에 할 수 있어요
        </h2>
        <p className="text-sm text-muted">카카오 계정으로 바로 시작해요. 센터·강사 소개와 시간표는 로그인 없이 볼 수 있어요.</p>
      </div>

      {error && (
        <p role="alert" className="card border-danger/40 p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {config?.kakao && (
        <button type="button" className="btn h-12 bg-[#FEE500] text-[#191600] hover:brightness-95" disabled={busy} onClick={kakao}>
          카카오로 시작하기
        </button>
      )}

      {config?.devLogin && (
        <form
          className="card flex flex-col gap-3 border-dashed p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void devLogin(key);
          }}
        >
          <div>
            <b className="text-sm">개발용 로그인</b>
            <p className="text-xs text-muted">카카오 키가 없는 개발 환경에서만 보여요. 같은 이름이면 같은 고객으로 로그인해요.</p>
          </div>
          <label className="flex flex-col gap-1">
            <span className="label">이름</span>
            <input className="input" value={key} onChange={(e) => setKey(e.target.value)} placeholder="예: 김하나" maxLength={30} />
          </label>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "로그인 중…" : "개발용 로그인"}
          </button>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="text-muted">데모 고객</span>
            {[
              ["demo-new", "처음 고객"],
              ["demo-applied", "신청 중"],
              ["demo-trial", "체험 예약"],
            ].map(([k, label]) => (
              <button key={k} type="button" className="chip h-7 px-3 text-xs" disabled={busy} onClick={() => void devLogin(k)}>
                {label}
              </button>
            ))}
          </div>
        </form>
      )}

      {config && !config.kakao && !config.devLogin && <p className="text-center text-sm text-muted">지금은 로그인할 수 없어요. 센터에 문의해 주세요.</p>}

      <p className="text-center text-xs text-muted">시작하면 이용약관과 개인정보 처리방침에 동의하게 됩니다.</p>
    </div>
  );
}

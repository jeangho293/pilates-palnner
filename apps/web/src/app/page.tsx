import Link from "next/link";
import { InstructorPhoto } from "@/components/instructor-photo";
import { TodaySchedule } from "@/components/today-schedule";
import { CENTER, FAQ, TRIAL_STEPS } from "@/lib/center";
import { CLASS_TYPE_LABEL, validPeriod, won } from "@/lib/format";
import { getInstructors, getProducts } from "@/lib/server-api";

/** 랜딩 (web-landing · web-landing-desktop) */
export default async function LandingPage() {
  const [instructors, products] = await Promise.all([getInstructors(), getProducts()]);

  return (
    <div className="container-page flex flex-col gap-14 py-6 md:gap-20 md:py-12">
      {/* 히어로 */}
      <section className="grid items-center gap-6 md:grid-cols-2 md:gap-10">
        <div className="order-2 flex flex-col gap-4 md:order-1">
          <h1 className="font-serif text-[32px] font-bold leading-tight md:text-[52px]">
            몸의 균형을 되찾는
            <br />
            소규모 필라테스
          </h1>
          <p className="text-muted md:text-lg">처음이어도 괜찮아요. 체험 수업으로 강사와 분위기를 먼저 느껴 보세요.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/apply" className="btn-primary">
              체험 수업 신청
            </Link>
            <Link href="/schedule" className="btn-outline">
              시간표 보기
            </Link>
          </div>
        </div>
        <div
          aria-hidden
          className="order-1 aspect-video rounded-card bg-[linear-gradient(135deg,var(--color-brand-soft),var(--color-surface-2)_55%,var(--color-sub-soft))] md:order-2 md:aspect-[4/3]"
        />
      </section>

      {/* 센터 소개 */}
      <section className="flex flex-col gap-4" aria-labelledby="about">
        <h2 id="about" className="font-serif text-2xl font-bold md:text-3xl">
          센터 소개
        </h2>
        <div className="grid gap-3 md:grid-cols-2 md:gap-6">
          <article className="card p-5">
            <span className="badge">그룹 수업</span>
            <h3 className="mt-2 text-lg font-semibold">정원 6명 이하 소규모 수업</h3>
            <p className="mt-1 text-muted">기구·매트 수업을 소규모로 진행해 강사가 한 명씩 자세를 봐 줍니다.</p>
          </article>
          <article className="card p-5">
            <span className="badge">개인 수업</span>
            <h3 className="mt-2 text-lg font-semibold">1:1 맞춤 수업</h3>
            <p className="mt-1 text-muted">통증·체형 고민에 맞춰 강사와 일대일로 진행합니다.</p>
          </article>
        </div>
      </section>

      {/* 강사 */}
      <section className="flex flex-col gap-4" aria-labelledby="instructors">
        <div className="flex items-end">
          <h2 id="instructors" className="font-serif text-2xl font-bold md:text-3xl">
            강사
          </h2>
          <Link href="/instructors" className="ml-auto text-sm text-muted underline-offset-4 hover:underline">
            전체 보기
          </Link>
        </div>
        {instructors.length === 0 ? (
          <p className="text-muted">강사 소개를 준비하고 있어요.</p>
        ) : (
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
            {instructors.slice(0, 4).map((i) => (
              <li key={i.id} className="w-40 shrink-0 snap-start md:w-auto">
                <Link href={`/instructors/${i.id}`} className="group flex flex-col gap-2">
                  <InstructorPhoto name={i.name} url={i.profileImageUrl} className="aspect-[4/5] w-full rounded-card" />
                  <span className="font-semibold group-hover:underline">{i.name}</span>
                  <span className="text-sm text-muted">{i.specialties.join(" · ") || "필라테스"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 이번 주 시간표 + 체험 순서 */}
      <section className="grid gap-10 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="flex items-end">
            <h2 className="font-serif text-2xl font-bold md:text-3xl">이번 주 시간표</h2>
            <Link href="/schedule" className="ml-auto text-sm text-muted underline-offset-4 hover:underline">
              전체 시간표
            </Link>
          </div>
          <TodaySchedule />
        </div>
        <div className="flex flex-col gap-4">
          <h2 className="font-serif text-2xl font-bold md:text-3xl">체험 수업은 이렇게 진행돼요</h2>
          <ol className="flex flex-col gap-4">
            {TRIAL_STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">
                  {i + 1}
                </span>
                <div>
                  <b>{s.title}</b>
                  <p className="text-sm text-muted">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 회원권 */}
      <section className="flex flex-col gap-4" aria-labelledby="products">
        <h2 id="products" className="font-serif text-2xl font-bold md:text-3xl">
          회원권
        </h2>
        {products.length === 0 ? (
          <p className="text-muted">회원권 가격은 상담 때 안내드려요.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-3 md:gap-5">
            {products.map((p) => (
              <li key={p.id} className="card flex items-center gap-3 p-5 md:flex-col md:items-start">
                <div className="flex-1">
                  <span className="badge">{CLASS_TYPE_LABEL[p.classType]}</span>
                  <h3 className="mt-2 font-semibold">{p.name}</h3>
                  <p className="text-sm text-muted">
                    {p.totalCount}회 · 유효기간 {validPeriod(p.validDays)}
                  </p>
                </div>
                <b className="text-lg md:text-2xl">{won(p.price)}</b>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted">체험 후 센터에서 등록할 수 있어요. 온라인 구매는 곧 열려요.</p>
      </section>

      {/* FAQ + 오시는 길 */}
      <section className="grid gap-10 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-2xl font-bold md:text-3xl">자주 묻는 질문</h2>
          {FAQ.map((f) => (
            <details key={f.q} className="card group p-4">
              <summary className="flex cursor-pointer list-none items-center font-semibold">
                <span className="flex-1">{f.q}</span>
                <span aria-hidden className="text-muted group-open:rotate-45">
                  ＋
                </span>
              </summary>
              <p className="mt-2 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <h2 className="font-serif text-2xl font-bold md:text-3xl">오시는 길</h2>
          <div aria-hidden className="grid h-48 place-items-center rounded-card bg-surface-2 text-sm text-muted">
            지도
          </div>
          <p className="text-sm text-muted">
            {CENTER.address}
            <br />
            {CENTER.hours}
          </p>
          <div className="flex gap-2">
            <a href={CENTER.mapUrl} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
              길찾기
            </a>
            <a href={`tel:${CENTER.phone}`} className="btn-outline btn-sm">
              전화하기
            </a>
          </div>
        </div>
      </section>

      {/* 마지막 신청 띠 */}
      <section className="card flex flex-col items-start gap-4 bg-brand-soft p-6 md:flex-row md:items-center md:p-8">
        <div className="flex-1">
          <h2 className="font-serif text-xl font-bold md:text-2xl">부담 없이 한 번 체험해 보세요</h2>
          <p className="text-muted">신청하면 센터가 하루 안에 연락드려요.</p>
        </div>
        <Link href="/apply" className="btn-primary">
          체험 수업 신청하기
        </Link>
      </section>
    </div>
  );
}

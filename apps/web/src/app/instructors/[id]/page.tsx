import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InstructorPhoto } from "@/components/instructor-photo";
import { CLASS_TYPE_LABEL, dateLabel, seatLabel, time } from "@/lib/format";
import { getInstructor } from "@/lib/server-api";

/** 강사 상세 (web-instructor-detail) */
export default function InstructorDetailPage({ params }: PageProps<"/instructors/[id]">) {
  return (
    <Suspense fallback={<div className="container-page py-12 text-muted">불러오는 중…</div>}>
      <InstructorDetail params={params} />
    </Suspense>
  );
}

async function InstructorDetail({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const instructor = Number.isInteger(id) ? await getInstructor(id) : null;

  if (!instructor) notFound();

  const upcoming = instructor.sessions.filter((s) => s.status !== "finished");

  return (
    <div className="container-page grid gap-8 py-6 md:grid-cols-[minmax(0,420px)_1fr] md:gap-12 md:py-12">
      <InstructorPhoto name={instructor.name} url={instructor.profileImageUrl} className="aspect-[4/5] w-full rounded-card" />
      <div className="flex flex-col gap-6">
        <div>
          <Link href="/instructors" className="text-sm text-muted hover:underline">
            ← 강사 목록
          </Link>
          <h1 className="mt-2 font-serif text-3xl font-bold">{instructor.name}</h1>
          <div className="mt-2 flex flex-wrap gap-1">
            {instructor.specialties.map((s) => (
              <span key={s} className="badge">
                {s}
              </span>
            ))}
          </div>
        </div>
        {instructor.introduction && (
          <section>
            <h2 className="font-semibold">소개</h2>
            <p className="mt-1 whitespace-pre-line text-muted">{instructor.introduction}</p>
          </section>
        )}
        {instructor.career && (
          <section>
            <h2 className="font-semibold">경력</h2>
            <p className="mt-1 whitespace-pre-line text-muted">{instructor.career}</p>
          </section>
        )}
        <section>
          <div className="flex items-end">
            <h2 className="font-semibold">이번 주 담당 수업</h2>
            <Link href={`/schedule?instructorId=${instructor.id}`} className="ml-auto text-sm text-muted hover:underline">
              시간표에서 보기
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="mt-2 text-sm text-muted">이번 주에 남은 수업이 없어요.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {upcoming.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3">
                  <b className="w-32 shrink-0 tabular-nums">
                    {dateLabel(s.startedOn)} {time(s.startedOn)}
                  </b>
                  <span className="flex-1">{s.title}</span>
                  <span className="badge">
                    {CLASS_TYPE_LABEL[s.classType]} · {seatLabel(s)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="sticky bottom-16 md:static">
          <Link href="/apply" className="btn-primary w-full md:w-auto">
            이 강사 수업 체험 신청
          </Link>
        </div>
      </div>
    </div>
  );
}

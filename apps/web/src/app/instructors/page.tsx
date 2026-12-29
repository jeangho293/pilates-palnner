import type { Metadata } from "next";
import Link from "next/link";
import { InstructorPhoto } from "@/components/instructor-photo";
import { getInstructors } from "@/lib/server-api";

export const metadata: Metadata = { title: "강사" };

/** 강사 목록 (web-instructor-list) — 백오피스에서 공개한 강사만, 등록순 */
export default async function InstructorsPage() {
  const instructors = await getInstructors();

  return (
    <div className="container-page flex flex-col gap-6 py-6 md:py-12">
      <div>
        <h1 className="font-serif text-2xl font-bold md:text-3xl">강사</h1>
        <p className="text-sm text-muted">센터에서 공개한 강사만 보여요.</p>
      </div>
      {instructors.length === 0 ? (
        <div className="py-16 text-center text-muted">
          아직 소개할 강사가 없어요.
          <div className="mt-4">
            <Link href="/schedule" className="btn-outline btn-sm">
              시간표 보기
            </Link>
          </div>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-4 md:gap-6">
          {instructors.map((i) => (
            <li key={i.id}>
              <Link href={`/instructors/${i.id}`} className="group flex items-center gap-4 sm:flex-col sm:items-stretch">
                <InstructorPhoto name={i.name} url={i.profileImageUrl} className="aspect-[4/5] w-24 shrink-0 rounded-md sm:w-full sm:rounded-card" />
                <div className="flex flex-1 flex-col gap-1">
                  <span className="text-lg font-semibold group-hover:underline">{i.name}</span>
                  <span className="flex flex-wrap gap-1">
                    {i.specialties.map((s) => (
                      <span key={s} className="badge">
                        {s}
                      </span>
                    ))}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

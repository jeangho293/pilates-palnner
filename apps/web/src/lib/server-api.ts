import { cacheLife } from "next/cache";
import type { PublicInstructor, PublicInstructorDetail, PublicProduct } from "./types";

/**
 * 서버 컴포넌트용 공개 데이터 조회 (로그인 없이 보는 정보만).
 * 자주 바뀌지 않는 강사·회원권은 몇 분씩 캐시한다. API가 꺼져 있으면 빈 값으로 화면을 그린다.
 */
const API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:3000";

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_ORIGIN}${path}`);
    if (!res.ok) return null;
    return ((await res.json()) as { data: T }).data;
  } catch {
    return null;
  }
}

export async function getInstructors(): Promise<PublicInstructor[]> {
  "use cache";
  cacheLife("minutes");
  return (await get<{ instructors: PublicInstructor[] }>("/public/instructors"))?.instructors ?? [];
}

export async function getInstructor(id: number): Promise<PublicInstructorDetail | null> {
  "use cache";
  cacheLife("minutes");
  return get<PublicInstructorDetail>(`/public/instructors/${id}`);
}

export async function getProducts(): Promise<PublicProduct[]> {
  "use cache";
  cacheLife("minutes");
  return (await get<{ products: PublicProduct[] }>("/public/membership-products"))?.products ?? [];
}

import type { ClassType, ConsultationStage, DesiredClassType, LeadSource } from "./types";

export const CLASS_TYPE_LABEL: Record<ClassType, string> = { group: "그룹 수업", private: "개인 수업" };
export const DESIRED_CLASS_TYPE_LABEL: Record<DesiredClassType, string> = { group: "그룹 수업", private: "개인 수업", undecided: "아직 모르겠어요" };
export const LEAD_SOURCE_LABEL: Record<LeadSource, string> = {
  search: "검색",
  instagram: "인스타그램",
  blog: "블로그",
  referral: "지인 소개",
  walk_in: "지나가다 봤어요",
  other: "기타",
};
/** 고객에게 보여 주는 진행 단계 (이탈은 별도 안내) */
export const STAGE_STEPS: { stage: ConsultationStage; label: string }[] = [
  { stage: "applied", label: "신청" },
  { stage: "contacted", label: "연락 완료" },
  { stage: "trial_scheduled", label: "체험 예약" },
  { stage: "trial_done", label: "체험 완료" },
  { stage: "enrolled", label: "등록 완료" },
];
export const STAGE_LABEL: Record<ConsultationStage, string> = {
  applied: "신청",
  contacted: "연락 완료",
  trial_scheduled: "체험 예약",
  trial_done: "체험 완료",
  enrolled: "등록 완료",
  dropped: "상담 종료",
};

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

/** "2027-01-04 19:00:00" → Date (KST 문자열을 그대로 해석) */
export function parseDateTime(value: string) {
  const [d, t = "00:00:00"] = value.split(" ");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  return new Date(y, m - 1, day, hh, mm);
}

export const time = (value: string) => value.slice(11, 16);
export function dateLabel(value: string) {
  const d = parseDateTime(value);
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${WEEKDAY[d.getDay()]})`;
}
export const weekdayOf = (d: Date) => WEEKDAY[d.getDay()];
export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
export function validPeriod(days: number) {
  return days % 30 === 0 ? `${days / 30}개월` : `${days}일`;
}

/** 로컬 날짜 → YYYY-MM-DD */
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
/** 그 날짜가 속한 주의 월요일 */
export function mondayOf(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return addDays(x, -((x.getDay() + 6) % 7));
}

export function seatLabel(s: { status: string; remainingSeats: number }) {
  if (s.status === "canceled") return "취소됨";
  if (s.status === "finished") return "종료";
  return s.remainingSeats > 0 ? `남은 자리 ${s.remainingSeats}` : "마감";
}

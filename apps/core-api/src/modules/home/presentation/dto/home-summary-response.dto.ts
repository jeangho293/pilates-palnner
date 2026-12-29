/**
 * GET /admins/home/summary 응답. role로 관리자·강사 응답을 구분한다.
 *
 * 관리자
 * - staff: 상태별 직원 수(ready·active·exited), 활성 직원 중 역할별 수(admins·instructors)
 * - instructors: 공개(public)·비공개(private)·전체(total), 작성 필요(needsWriting = 소개글이나 전문 분야가 빈 프로필)
 * - customers: 이번 주(월요일 0시 KST 이후) 가입(thisWeek)·전체(total)
 *
 * 강사
 * - profile: 내 강사 프로필의 id·표시 이름(name)·사진·공개 여부·전문 분야·마지막 수정 시각
 */
export interface AdminHomeSummaryResponse {
  role: 'admin';
  staff: { ready: number; active: number; exited: number; admins: number; instructors: number };
  instructors: { public: number; private: number; total: number; needsWriting: number };
  customers: { thisWeek: number; total: number };
}

export interface InstructorHomeSummaryResponse {
  role: 'instructor';
  profile: {
    id: number;
    name: string;
    profileImageUrl: string | null;
    isPublic: boolean;
    specialties: string[];
    updatedAt: Date;
  };
}

export type HomeSummaryResponse = AdminHomeSummaryResponse | InstructorHomeSummaryResponse;

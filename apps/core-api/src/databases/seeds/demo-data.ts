import dayjs from 'dayjs';
import type { CalendarDate } from '@libs/types';
import { StaffRole } from '@modules/staff/domain/staff.entity';

/**
 * 포트폴리오 데모 데이터. 백오피스 mock seed(apps/back-office/src/mocks/seed.ts)와 같은 계정·고객을 만든다.
 * 비밀번호를 정하지 않은 계정은 DEFAULT_PASSWORD를 쓴다.
 */
export const DEFAULT_PASSWORD = 'pilates1234!';

export interface DemoStaff {
  name: string;
  email: string;
  role: StaffRole;
  password?: string;
  /** 퇴사 직원 */
  exited?: boolean;
  createdDaysAgo: number;
  /** null이면 아직 로그인한 적 없음 → 준비 상태 */
  lastLoginHoursAgo: number | null;
  profile?: {
    name: string;
    isPublic: boolean;
    specialties: string[];
    career: string;
    introduction: string;
  };
}

export const DEMO_STAFFS: DemoStaff[] = [
  {
    name: '김원장',
    email: 'admin@pilates.dev',
    role: StaffRole.ADMIN,
    password: 'admin1234!',
    createdDaysAgo: 120,
    lastLoginHoursAgo: 2,
  },
  { name: '박실장', email: 'manager@pilates.dev', role: StaffRole.ADMIN, createdDaysAgo: 90, lastLoginHoursAgo: 30 },
  {
    name: '이수진',
    email: 'sujin@pilates.dev',
    role: StaffRole.INSTRUCTOR,
    password: 'sujin1234!',
    createdDaysAgo: 48,
    lastLoginHoursAgo: 17,
    profile: {
      name: '이수진',
      isPublic: true,
      specialties: ['재활', '체형 교정'],
      career: '- 국제 재활 필라테스 자격 (2019)\n- ○○ 필라테스 수석 강사 4년',
      introduction: '몸의 균형을 되찾는 수업을 합니다. 통증이 있는 분도 편하게 시작하세요.',
    },
  },
  {
    name: '정유나',
    email: 'yuna@pilates.dev',
    role: StaffRole.INSTRUCTOR,
    createdDaysAgo: 40,
    lastLoginHoursAgo: 60,
    profile: {
      name: '정유나',
      isPublic: true,
      specialties: ['매트', '호흡'],
      career: '- 매트 필라테스 지도자 과정 수료\n- 요가·필라테스 강사 6년',
      introduction: '호흡에 집중하는 매트 수업으로 하루의 긴장을 풀어 드립니다.',
    },
  },
  {
    name: '한서윤',
    email: 'seoyun@pilates.dev',
    role: StaffRole.INSTRUCTOR,
    createdDaysAgo: 35,
    lastLoginHoursAgo: 8,
    profile: {
      name: '서윤 강사',
      isPublic: true,
      specialties: ['기구', '산전·산후'],
      career: '- 리포머·캐딜락 기구 과정 수료\n- 산전·산후 필라테스 전문 과정',
      introduction: '산전·산후 회복과 기구 수업을 맡고 있어요.',
    },
  },
  {
    name: '오지민',
    email: 'jimin@pilates.dev',
    role: StaffRole.INSTRUCTOR,
    createdDaysAgo: 28,
    lastLoginHoursAgo: 100,
    profile: {
      name: '오지민',
      isPublic: false,
      specialties: ['다이어트', '근력'],
      career: '- 생활체육지도사 2급\n- 퍼스널 트레이닝 3년',
      introduction: '근력과 체력을 함께 키우는 리듬감 있는 수업입니다.',
    },
  },
  {
    name: '강도윤',
    email: 'doyun@pilates.dev',
    role: StaffRole.INSTRUCTOR,
    createdDaysAgo: 21,
    lastLoginHoursAgo: 5,
    profile: {
      name: '강도윤',
      isPublic: true,
      specialties: ['남성 필라테스', '척추 건강'],
      career: '- 물리치료학 전공\n- 재활 센터 근무 2년',
      introduction: '허리·목 통증이 있는 직장인을 위한 수업을 합니다.',
    },
  },
  {
    name: '윤가람',
    email: 'garam@pilates.dev',
    role: StaffRole.INSTRUCTOR,
    createdDaysAgo: 14,
    lastLoginHoursAgo: 48,
    profile: {
      name: '윤가람',
      isPublic: false,
      specialties: ['스트레칭'],
      career: '- 필라테스 지도자 과정 수료 (2025)',
      introduction: '',
    },
  },
  {
    // 준비 상태 데모 계정 — 첫 로그인하면 활성으로 바뀐다
    name: '박하늘',
    email: 'haneul@pilates.dev',
    role: StaffRole.INSTRUCTOR,
    password: 'haneul1234!',
    createdDaysAgo: 5,
    lastLoginHoursAgo: null,
    profile: { name: '박하늘', isPublic: false, specialties: [], career: '', introduction: '' },
  },
  {
    // 퇴사 데모 계정 — 로그인이 거부된다
    name: '최민지',
    email: 'minji@pilates.dev',
    role: StaffRole.INSTRUCTOR,
    password: 'minji1234!',
    exited: true,
    createdDaysAgo: 100,
    lastLoginHoursAgo: 24 * 50,
    profile: {
      name: '최민지',
      isPublic: false,
      specialties: ['기구'],
      career: '- 기구 필라테스 강사 3년',
      introduction: '기구 수업 전문 강사입니다.',
    },
  },
];

export interface DemoCustomer {
  kakaoId: string;
  name: string;
  /** 휴대폰 번호 미입력 고객도 있다 */
  phoneNumber: string | null;
  privacyAgreedOn: CalendarDate;
  createdAt: Date;
}

const FAMILY = [
  '김',
  '이',
  '박',
  '최',
  '정',
  '강',
  '조',
  '윤',
  '장',
  '임',
  '한',
  '오',
  '서',
  '신',
  '권',
  '황',
  '안',
  '송',
  '류',
  '홍',
];
const GIVEN = [
  '하나',
  '민서',
  '지우',
  '서연',
  '예린',
  '수아',
  '하은',
  '지민',
  '채원',
  '유진',
  '다은',
  '소율',
  '나연',
  '가은',
  '현우',
  '도현',
  '서준',
  '시우',
  '은지',
  '혜린',
  '보람',
  '세아',
  '윤아',
  '지호',
  '태희',
];

/** 같은 시드면 항상 같은 순서의 난수 (이름·번호가 매번 같게) */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/**
 * 예시 고객 36명. 앞의 6명은 이번 주 가입, 3명(8·21·34번째)은 휴대폰 번호 미입력.
 */
export function buildDemoCustomers(now = dayjs()): DemoCustomer[] {
  const rand = rng(20261119);
  const weekStart = now.startOf('day').subtract((now.day() + 6) % 7, 'day');
  const customers: DemoCustomer[] = [];

  for (let i = 0; i < 36; i++) {
    const id = i + 1;
    const name =
      i === 0 ? '김하나' : `${FAMILY[Math.floor(rand() * FAMILY.length)]}${GIVEN[Math.floor(rand() * GIVEN.length)]}`;
    const mid = String(1000 + Math.floor(rand() * 9000));
    const last = String(1000 + Math.floor(rand() * 9000));
    const phoneNumber = i === 0 ? '010-1234-5678' : i % 13 === 7 ? null : `010-${mid}-${last}`;
    const createdAt =
      i < 6
        ? weekStart.add((now.diff(weekStart) * (6 - i)) / 7, 'millisecond')
        : weekStart.subtract((1 + rand() * 120) * 24, 'hour');

    customers.push({
      kakaoId: `kakao_${300000 + id * 7}`,
      name,
      phoneNumber,
      privacyAgreedOn: createdAt.format('YYYY-MM-DD HH:mm:ss') as CalendarDate,
      createdAt: createdAt.toDate(),
    });
  }

  return customers;
}

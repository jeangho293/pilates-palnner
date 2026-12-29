import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import type { CalendarDate } from '@libs/types';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault('Asia/Seoul');

/**
 * 이번 주 월요일 0시(KST). '이번 주 가입' 같은 주 단위 집계 기준.
 */
export function startOfThisWeek(): Date {
  const now = dayjs().tz();
  const daysFromMonday = (now.day() + 6) % 7;

  return now.startOf('day').subtract(daysFromMonday, 'day').toDate();
}

export function today(format: 'YYYY-MM-DD' | 'YYYY-MM-DD HH:mm:ss' = 'YYYY-MM-DD'): CalendarDate {
  return dayjs().tz().format(format) as CalendarDate;
}

import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * 출석 QR 토큰 — 날짜(KST, YYYY-MM-DD)와 서버 비밀값으로 만든 HMAC. 날짜가 바뀌면 토큰도 바뀌므로
 * 지난 날짜의 QR이나 캡처한 QR로는 다른 날 체크인할 수 없다. (체크인 검증은 고객 웹 MVP2가 같은 함수를 쓴다)
 */
export function createAttendanceToken(date: string, secret: string) {
  return createHmac('sha256', secret).update(`attendance:${date}`).digest('base64url').slice(0, 22);
}

export function verifyAttendanceToken(token: string, date: string, secret: string) {
  const expected = Buffer.from(createAttendanceToken(date, secret));
  const actual = Buffer.from(token ?? '');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

import type { DateTime } from '@/entities/activity';
import type { SubmissionStatus } from '../model/types';

/** 호스트가 보는 대상자마다의 상태(계약 "참가자에게 보이는 상태는 넷") */
export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  NOT_SUBMITTED: '안 냄',
  SUBMITTED: '냄',
  LATE: '늦게 냄',
  MISSED: '놓침',
};

export const SUBMISSION_STATUSES = [
  'NOT_SUBMITTED',
  'SUBMITTED',
  'LATE',
  'MISSED',
] as const satisfies readonly SubmissionStatus[];

const day = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
  timeZone: 'UTC',
});

/**
 * 과제의 때 한 줄("2026. 11. 17. (화) 21:00"). 시각을 모르면 서버가 보는 시각을 괄호로 붙인다
 * (마감은 그날 23:59, 열리는 때는 그날 00:00)
 */
export function formatMoment(value: DateTime, unknownTime: '23:59' | '00:00') {
  const date = day.format(new Date(`${value.date}T00:00:00Z`));
  return value.time ? `${date} ${value.time}` : `${date} (${unknownTime})`;
}

const seoul = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Seoul',
});

/** 낸 시각(ISO 8601)을 서울 시각으로 */
export const formatSubmittedAt = (iso: string) => seoul.format(new Date(iso));

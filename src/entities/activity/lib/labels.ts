import type {
  JoinMode,
  RecruitmentStatus,
  SchedulePhase,
  ScheduleRepeat,
  StageRole,
  StatusOptionKind,
  Weekday,
  TrackGroupLabel,
  TrackGroupMode,
  TrackIcon,
} from '../model/types';

export const PHASE_LABELS: Record<SchedulePhase, string> = {
  SELECTION: '선발 과정',
  ACTIVITY: '활동 일정',
};

export const STATUS_KIND_LABELS: Record<StatusOptionKind, string> = {
  PASSED: '통과',
  FAILED: '탈락',
  OTHER: '그 밖',
};

export const JOIN_MODE_LABELS: Record<JoinMode, string> = {
  EXTERNAL: '바깥 신청 링크',
  INSTANT: '앱에서 바로 참여',
  APPROVAL: '앱에서 신청 · 승인',
};

export const RECRUITMENT_STATUS_LABELS: Record<RecruitmentStatus, string> = {
  OPEN: '모집 중',
  UPCOMING: '모집 예정',
  CLOSED: '모집 끝',
};

export const GROUP_LABEL_LABELS: Record<TrackGroupLabel, string> = {
  TRACK: '트랙',
  FIELD: '분야',
  JOB_FAMILY: '직군',
  REGION: '지역',
  CUSTOM: '그 밖',
};

/** 구분의 방식(계약 "참가자의 트랙을 정하는 방식") */
export const TRACK_GROUP_MODE_LABELS: Record<TrackGroupMode, string> = {
  PICK: '골라 담기',
  APPLY: '지원할 때 고름',
  ASSIGN: '호스트가 배정',
};

/** 선발 일정이 단계에서 맡는 역할 */
export const STAGE_ROLE_LABELS: Record<StageRole, string> = {
  STEP: '진행',
  ANNOUNCEMENT: '발표',
};

export const TRACK_ICON_LABELS: Record<TrackIcon, string> = {
  FORK: '갈림길',
  LAYERS: '겹친 층',
  BRIEFCASE: '서류 가방',
  PIN: '핀(지역)',
  SCHOOL: '학교(캠퍼스)',
  BOOK: '책',
};

/** 모르는 값은 받은 글자 그대로 */
export const labelOf = <K extends string>(
  labels: Record<K, string>,
  value: string,
) => labels[value as K] ?? value;

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  SUNDAY: '일',
  MONDAY: '월',
  TUESDAY: '화',
  WEDNESDAY: '수',
  THURSDAY: '목',
  FRIDAY: '금',
  SATURDAY: '토',
};
const UNIT = {
  DAILY: ['매일', '일'],
  WEEKLY: ['매주', '주'],
  MONTHLY: ['매월', '개월'],
  YEARLY: ['매년', '년'],
} as const;

/** 반복 한 줄 요약: "2주마다 월·목 · 2026-12-31까지 · 1일 건너뜀" */
export function repeatSummary(repeat: ScheduleRepeat) {
  const [every, unit] = UNIT[repeat.frequency];
  const parts = [repeat.interval > 1 ? `${repeat.interval}${unit}마다` : every];
  if (repeat.weekdays?.length)
    parts.push(repeat.weekdays.map((d) => WEEKDAY_LABELS[d]).join('·'));
  const { monthly } = repeat;
  if (monthly) {
    const day =
      'day' in monthly
        ? `${monthly.day}일`
        : `${monthly.nth === -1 ? '마지막' : `${monthly.nth}째`} ${WEEKDAY_LABELS[monthly.weekday]}요일`;
    parts.push(repeat.month ? `${repeat.month}월 ${day}` : day);
  }
  const tail = [parts.join(' ')];
  if (repeat.until) tail.push(`${repeat.until}까지`);
  else if (repeat.count) tail.push(`${repeat.count}회`);
  if (repeat.skipDates.length)
    tail.push(`건너뛸 날 ${repeat.skipDates.length}개`);
  return tail.join(' · ');
}

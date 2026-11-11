import type {
  JoinMode,
  RecruitmentStatus,
  SchedulePhase,
  StatusOptionKind,
  TrackGroupLabel,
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

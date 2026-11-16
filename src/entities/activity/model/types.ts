import type { Program } from '@/entities/program';

/** 날짜와 시각(한국 시각). date는 yyyy-MM-dd, time은 HH:mm이고 모르면 null */
export type DateTime = { date: string; time: string | null };

/** 범위. 모르는 쪽은 null */
export type DateRange = { from: DateTime | null; to: DateTime | null };

export type Place = {
  name: string | null;
  address: string | null;
  short: string | null;
  lat: number | null;
  lng: number | null;
};

export type SchedulePhase = 'SELECTION' | 'ACTIVITY';
export type StatusOptionKind = 'PASSED' | 'FAILED' | 'OTHER';

export type StatusOption = {
  id?: string;
  kind: StatusOptionKind;
  label: string;
};

export type Weekday =
  | 'SUNDAY'
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY';

/** 반복 규칙(서버 활동 API "반복"). 이 화면은 편집하지 않고 받은 그대로 다시 보낸다 */
export type ScheduleRepeat = {
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  interval: number;
  weekdays: Weekday[] | null;
  monthly: { day: number } | { nth: number; weekday: Weekday } | null;
  month: number | null;
  /** yyyy-MM-dd */
  until: string | null;
  count: number | null;
  skipDates: string[];
};

/** 선발 일정이 그 단계에서 맡는 역할: 진행 일시(시험 날 · 면접 기간)나 발표 예정일 */
export type StageRole = 'STEP' | 'ANNOUNCEMENT';

/** 선발 일정이 가리키는 선발 단계(서버 활동 API "선발 단계"). index는 같은 본문 selectionStages의 자리(0부터) */
export type ScheduleStage = {
  /** 응답만. 요청에 넣어도 서버가 읽지 않는다 */
  id?: string;
  index: number;
  role: StageRole;
};

/** 선발 단계의 순서와 이름. 날짜는 없고 선발 일정이 stage로 가리킨다 */
export type SelectionStage = { id?: string; name: string };

/** 일정. from과 dateLabel 가운데 꼭 하나만 있다 */
export type Schedule = {
  id?: string;
  phase: SchedulePhase;
  title: string;
  from: DateTime | null;
  to: DateTime | null;
  dateLabel: string | null;
  statusOptions: StatusOption[];
  place: Place | null;
  onlineUrl: string | null;
  repeat: ScheduleRepeat | null;
  /** 응답만: 펼친 가까운 회차. 요청에는 싣지 않는다 */
  occurrences?: { from: DateTime; to?: DateTime | null }[] | null;
  /** 선발 단계를 적은 활동의 선발 일정이 가리키는 단계. 그 밖에는 null. #248 전 서버는 싣지 않는다 */
  stage?: ScheduleStage | null;
};

/**
 * 항목 일정: replaces는 대신하는 기본 일정의 자리(같은 본문 schedules, 0부터), null이면 더하는 일정.
 * #248 뒤 서버는 늘 null을 주고 null이 아닌 값을 400으로 막는다(일정은 더하기만 한다)
 */
export type TrackSchedule = Schedule & {
  replaces: number | null;
  /** 응답만 */
  replacesScheduleId?: string | null;
};

/** 항목 덮어쓰기. null이면 기본값을 따른다 */
export type TrackOverrides = {
  place: Place | null;
  eligibility: string[] | null;
  preferredEligibility: string[] | null;
  fee: string | null;
  benefits: string[] | null;
  period: DateRange | null;
  schedules: TrackSchedule[];
};

export type Track = { id?: string; name: string; overrides: TrackOverrides };

export type TrackGroupLabel =
  'TRACK' | 'FIELD' | 'JOB_FAMILY' | 'REGION' | 'CUSTOM';
export type TrackIcon =
  'FORK' | 'LAYERS' | 'BRIEFCASE' | 'PIN' | 'SCHOOL' | 'BOOK';

/** 참가자의 항목을 정하는 방식(서버 활동 API "구분의 방식"): 골라 담기 · 지원할 때 고름 · 호스트가 배정 */
export type TrackGroupMode = 'PICK' | 'APPLY' | 'ASSIGN';

export type TrackGroup = {
  id?: string;
  label: TrackGroupLabel;
  name: string;
  icon: TrackIcon | null;
  tracks: Track[];
  /** #248 전 서버는 싣지 않는다(그때의 뜻은 APPLY). 빼고 보내면 서버가 APPLY로 저장한다 */
  mode?: TrackGroupMode;
};

/** 항목을 둘 이상 붙인 일정그룹(서버 활동 API "일정그룹"). 항목이 없으면 활동 schedules, 하나면 그 항목의 overrides.schedules */
export type ScheduleGroup = {
  id?: string;
  /** 이미 저장된 항목의 id, 둘 이상 */
  trackIds: string[];
  schedules: Schedule[];
};

/** 충돌 경고(응답만): 같은 칸을 서로 다른 묶음의 항목이 덮어쓰는 곳 */
export type TrackConflict = {
  field: string;
  replaces: number | null;
  replacesScheduleId: string | null;
  trackIds: string[];
};

export type JoinMode = 'EXTERNAL' | 'INSTANT' | 'APPROVAL';
export type RecruitmentStatus = 'OPEN' | 'UPCOMING' | 'CLOSED';

/** 활동(조회 · 만들기 · 고치기 응답, 관리 목록의 항목). 쓰는 칸만 적는다 */
export type Activity = {
  id: string;
  programId: string;
  name: string;
  recruitment: DateRange;
  period: DateRange;
  place: Place | null;
  applyUrl: string | null;
  officialUrl: string | null;
  eligibility: string[];
  preferredEligibility: string[];
  fee: string | null;
  benefits: string[];
  schedules: Schedule[];
  trackGroups: TrackGroup[];
  /** #248 전 서버는 싣지 않는다(없으면 빈 목록으로 읽는다) */
  scheduleGroups?: ScheduleGroup[];
  /** #248 전 서버는 싣지 않는다(없으면 빈 목록으로 읽는다) */
  selectionStages?: SelectionStage[];
  trackConflicts: TrackConflict[];
  recruitmentStatus: RecruitmentStatus;
  /** 딸린 프로그램(프로그램 응답 그대로). 이 화면은 이름과 종류(이벤트에는 챕터 · 과제가 없다)만 쓴다 */
  program: { id: string; name: string; mode?: 'PROGRAM' | 'EVENT' };
  joinMode: JoinMode;
  capacity: number | null;
  minParticipants: number | null;
  /** 닫은 시각(UTC ISO 8601). 닫지 않았으면 null */
  closedAt: string | null;
};

export type ActivityPage = { items: Activity[]; totalCount: number };

/** 전체 목록(GET /v1/activities)의 항목: 목록 행에 보이는 만큼만 싣는 요약이다. 쓰는 칸만 적는다 */
export type ActivitySummary = {
  id: string;
  programId: string;
  name: string;
  recruitment: DateRange;
  recruitmentStatus: RecruitmentStatus;
  /** 딸린 프로그램(프로그램 응답 그대로) */
  program: Program;
  joinMode: JoinMode;
  capacity: number | null;
  /** 닫은 시각(UTC ISO 8601). 닫지 않았으면 null */
  closedAt: string | null;
};

export type ActivitySummaryPage = {
  items: ActivitySummary[];
  totalCount: number;
};

/**
 * 만들기 · 고치기 본문. 고치기는 전체 바꾸기라 빠진 칸은 비워진다.
 * 일정 · 선택지 · 묶음 · 항목의 id를 그대로 두어야 그 행이 남는다(빼면 새 행이고 옛 행은 지워진다)
 */
export type ActivityInput = {
  programId: string;
  name: string;
  recruitment: DateRange;
  period: DateRange;
  place: Place | null;
  applyUrl: string | null;
  officialUrl: string | null;
  eligibility: string[];
  preferredEligibility: string[];
  fee: string | null;
  benefits: string[];
  schedules: Schedule[];
  trackGroups: (TrackGroup & { mode: TrackGroupMode })[];
  /** 빼면 서버가 지운다(전체 바꾸기). #248 전 서버는 모르는 칸이라 읽지 않는다 */
  scheduleGroups: ScheduleGroup[];
  selectionStages: SelectionStage[];
  joinMode: JoinMode;
  capacity: number | null;
  minParticipants: number | null;
};

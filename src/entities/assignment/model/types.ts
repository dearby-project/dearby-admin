import type { DateRange, DateTime } from '@/entities/activity';

/** 챕터(서버 챕터와 과제 API "챕터"). 보낸 순서가 챕터 순서다 */
export type Chapter = {
  id: string;
  name: string;
  /** 속한 일정(이 활동의 일정 id). 일정은 챕터 하나에만 속한다 */
  scheduleIds: string[];
  /** 응답만: 속한 과제(마감 순). 과제는 과제 본문의 chapterId로 넣는다 */
  assignmentIds: string[];
  /** 응답만: 속한 일정(시작 · 끝)과 과제(시작 · 마감) 가운데 가장 이른 것과 가장 늦은 것. 없으면 두 칸이 null */
  period: DateRange;
};

/** 챕터 통째로 바꾸기 본문의 한 줄. id가 있으면 고친 것, 없으면 새 챕터, 빠진 챕터는 지운다 */
export type ChapterInput = { id?: string; name: string; scheduleIds: string[] };

export type Chapters = { chapters: Chapter[] };

/** 참가자로 본 상태. 제출 현황에서는 대상자마다의 상태다 */
export type SubmissionStatus =
  'NOT_SUBMITTED' | 'SUBMITTED' | 'LATE' | 'MISSED';

/** 낸 것 */
export type Submission = {
  links: string[];
  memo: string | null;
  /** ISO 8601 */
  submittedAt: string;
  late: boolean;
};

/** 호스트로 본 목록에만: 대상인 확정된 참가자 수, 마감 전에 낸 수, 늦게 낸 수 */
export type SubmissionCounts = {
  targets: number;
  submitted: number;
  late: number;
};

/** 과제(목록의 항목 · 만들기 · 고치기 응답) */
export type Assignment = {
  id: string;
  activityId: string;
  chapterId: string | null;
  title: string;
  description: string | null;
  howToSubmit: string | null;
  /** 낼 수 있기 시작하는 때. 없으면 바로. 시각을 모르면 그날 00:00 */
  opensAt: DateTime | null;
  /** 마감. 시각을 모르면 그날 23:59 */
  dueAt: DateTime;
  acceptLate: boolean;
  /** 대상 트랙. 비면 모두(다른 구분끼리 그리고, 같은 구분끼리 또는) */
  trackIds: string[];
  status: SubmissionStatus | null;
  submission: Submission | null;
  /** 호스트로 본 목록에만. 만들기 · 고치기 응답에서는 null */
  counts: SubmissionCounts | null;
};

/** 만들기 · 고치기 본문(고치기는 통째로 바꾸기) */
export type AssignmentInput = {
  chapterId: string | null;
  title: string;
  description: string | null;
  howToSubmit: string | null;
  opensAt: DateTime | null;
  dueAt: DateTime;
  acceptLate: boolean;
  trackIds: string[];
};

/** 과제 목록. 호스트면 host true와 모든 과제(counts) */
export type AssignmentList = { host: boolean; items: Assignment[] };

/** 제출 현황의 한 줄: 대상인 확정된 참가자(신청 순) */
export type SubmissionRow = {
  userId: string;
  handle: string | null;
  name: string | null;
  imageUrl: string | null;
  trackIds: string[];
  status: SubmissionStatus;
  submission: Submission | null;
};

export type SubmissionList = {
  assignmentId: string;
  totalCount: number;
  items: SubmissionRow[];
};

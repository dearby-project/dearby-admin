import type { DateTime } from '@/entities/activity';
import type { Assignment, AssignmentInput } from '@/entities/assignment';
import type { DateTimeDraft } from '@/shared/ui';

// 과제 시트의 초안과 서버 본문 사이의 변환, 저장 전 검사(서버 "과제" 칸 규칙과 같은 것)

export const LIMITS = {
  title: 100,
  description: 5000,
  howToSubmit: 500,
} as const;

export type AssignmentDraft = {
  /** 빈 글자면 챕터 없음 */
  chapterId: string;
  title: string;
  description: string;
  howToSubmit: string;
  opensAt: DateTimeDraft;
  dueAt: DateTimeDraft;
  acceptLate: boolean;
  trackIds: string[];
};

const fromDateTime = (value: DateTime | null): DateTimeDraft => ({
  date: value?.date ?? '',
  time: value?.time ?? '',
});

const toDateTime = (value: DateTimeDraft): DateTime | null =>
  value.date ? { date: value.date, time: value.time || null } : null;

export const toDraft = (assignment?: Assignment): AssignmentDraft => ({
  chapterId: assignment?.chapterId ?? '',
  title: assignment?.title ?? '',
  description: assignment?.description ?? '',
  howToSubmit: assignment?.howToSubmit ?? '',
  opensAt: fromDateTime(assignment?.opensAt ?? null),
  dueAt: fromDateTime(assignment?.dueAt ?? null),
  acceptLate: assignment?.acceptLate ?? false,
  trackIds: assignment?.trackIds ?? [],
});

const text = (value: string) => value.trim() || null;

/** 서버 본문(통째로 바꾸기라 모든 칸을 보낸다). 마감이 없으면 null(저장 전 검사가 막는다) */
export function toInput(draft: AssignmentDraft): AssignmentInput | null {
  const dueAt = toDateTime(draft.dueAt);
  if (!dueAt) return null;
  return {
    chapterId: draft.chapterId || null,
    title: draft.title.trim(),
    description: text(draft.description),
    howToSubmit: text(draft.howToSubmit),
    opensAt: toDateTime(draft.opensAt),
    dueAt,
    acceptLate: draft.acceptLate,
    trackIds: draft.trackIds,
  };
}

/** 서버가 보는 때(시각을 모르면 마감은 23:59, 시작은 00:00)를 견줄 수 있는 글자로 */
const momentOf = (value: DateTimeDraft, unknownTime: string) =>
  `${value.date}T${value.time || unknownTime}`;

/** 마감이 바뀌었는지(서버가 "마감이 바뀌었어요" 알림을 보내는 조건: 날짜와 시각 칸이 다름) */
export const dueChanged = (before: DateTime, draft: AssignmentDraft) =>
  before.date !== draft.dueAt.date || (before.time ?? '') !== draft.dueAt.time;

export type Problems = Partial<
  Record<'title' | 'description' | 'howToSubmit' | 'dueAt', string>
>;

/** 칸마다 저장을 막는 문제(서버 400과 같은 규칙) */
export function assignmentProblems(draft: AssignmentDraft): Problems {
  const problems: Problems = {};
  const title = draft.title.trim();
  if (title === '') problems.title = '제목을 적어 주세요';
  else if (title.length > LIMITS.title)
    problems.title = `제목은 ${LIMITS.title}자까지예요`;
  if (draft.description.trim().length > LIMITS.description)
    problems.description = `설명은 ${LIMITS.description}자까지예요`;
  if (draft.howToSubmit.trim().length > LIMITS.howToSubmit)
    problems.howToSubmit = `제출 방법은 ${LIMITS.howToSubmit}자까지예요`;
  if (!draft.dueAt.date) problems.dueAt = '마감 날짜를 골라 주세요';
  else if (
    draft.opensAt.date &&
    momentOf(draft.dueAt, '23:59') < momentOf(draft.opensAt, '00:00')
  )
    problems.dueAt = '마감은 열리는 때보다 앞설 수 없어요';
  return problems;
}

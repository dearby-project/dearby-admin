import type {
  CollectedActivity,
  CollectedMoment,
  CollectedSchedule,
  SchedulePhase,
} from '@/entities/collection';
import type { DateTimeDraft } from '@/shared/ui';

// 정답 편집기의 초안과 서버 본문(수집한 활동) 사이의 변환

export const COMMENT_MAX = 2000;

export type ScheduleDraft = {
  key: string;
  phase: SchedulePhase;
  title: string;
  from: DateTimeDraft;
  to: DateTimeDraft;
  dateLabel: string;
  sourceUrl: string;
};

/** 칸마다 입력 중인 글. 줄 목록(참여 조건 · 우대 조건 · 혜택)은 한 줄에 하나인 글이다 */
export type ActivityDraft = {
  name: string;
  recruitmentFrom: DateTimeDraft;
  recruitmentTo: DateTimeDraft;
  periodFrom: DateTimeDraft;
  periodTo: DateTimeDraft;
  placeName: string;
  placeAddress: string;
  placeShort: string;
  applyUrl: string;
  officialUrl: string;
  description: string;
  descriptionSourceUrl: string;
  eligibility: string;
  preferredEligibility: string;
  fee: string;
  benefits: string;
  schedules: ScheduleDraft[];
};

const momentDraft = (moment: CollectedMoment | null | undefined) => ({
  date: moment?.date ?? '',
  time: moment?.time ?? '',
});

const toMoment = (draft: DateTimeDraft): CollectedMoment | null =>
  draft.date.trim() === ''
    ? null
    : { date: draft.date.trim(), time: draft.time.trim() || null };

const lines = (values: string[] | null | undefined) =>
  (values ?? []).join('\n');

const toLines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

const orNull = (text: string) => text.trim() || null;

export const newSchedule = (): ScheduleDraft => ({
  key: crypto.randomUUID(),
  phase: 'ACTIVITY',
  title: '',
  from: { date: '', time: '' },
  to: { date: '', time: '' },
  dateLabel: '',
  sourceUrl: '',
});

const scheduleDraft = (schedule: CollectedSchedule): ScheduleDraft => ({
  key: crypto.randomUUID(),
  phase: schedule.phase,
  title: schedule.title ?? '',
  from: momentDraft(schedule.from),
  to: momentDraft(schedule.to),
  dateLabel: schedule.dateLabel ?? '',
  sourceUrl: schedule.sourceUrl ?? '',
});

/** 반영할 값(effective)으로 채운 초안 */
export const toDraft = (activity: CollectedActivity): ActivityDraft => ({
  name: activity.name ?? '',
  recruitmentFrom: momentDraft(activity.recruitment?.from),
  recruitmentTo: momentDraft(activity.recruitment?.to),
  periodFrom: momentDraft(activity.period?.from),
  periodTo: momentDraft(activity.period?.to),
  placeName: activity.place?.name ?? '',
  placeAddress: activity.place?.address ?? '',
  placeShort: activity.place?.short ?? '',
  applyUrl: activity.applyUrl ?? '',
  officialUrl: activity.officialUrl ?? '',
  description: activity.description ?? '',
  descriptionSourceUrl: activity.descriptionSourceUrl ?? '',
  eligibility: lines(activity.eligibility),
  preferredEligibility: lines(activity.preferredEligibility),
  fee: activity.fee ?? '',
  benefits: lines(activity.benefits),
  schedules: (activity.schedules ?? []).map(scheduleDraft),
});

/** 서버로 보낼 정답 전체. 비운 글은 null, 날짜가 없는 때는 null이다 */
export function toActivity(draft: ActivityDraft): CollectedActivity {
  const place = {
    name: orNull(draft.placeName),
    address: orNull(draft.placeAddress),
    short: orNull(draft.placeShort),
  };
  return {
    name: draft.name.trim(),
    recruitment: {
      from: toMoment(draft.recruitmentFrom),
      to: toMoment(draft.recruitmentTo),
    },
    period: {
      from: toMoment(draft.periodFrom),
      to: toMoment(draft.periodTo),
    },
    place: place.name || place.address || place.short ? place : null,
    applyUrl: orNull(draft.applyUrl),
    officialUrl: orNull(draft.officialUrl),
    description: orNull(draft.description),
    descriptionSourceUrl: orNull(draft.descriptionSourceUrl),
    eligibility: toLines(draft.eligibility),
    preferredEligibility: toLines(draft.preferredEligibility),
    fee: orNull(draft.fee),
    benefits: toLines(draft.benefits),
    schedules: draft.schedules.map((schedule) => ({
      phase: schedule.phase,
      title: schedule.title.trim(),
      from: toMoment(schedule.from),
      to: toMoment(schedule.to),
      dateLabel: orNull(schedule.dateLabel),
      sourceUrl: orNull(schedule.sourceUrl),
    })),
  };
}

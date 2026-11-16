import type {
  Activity,
  DateTime,
  Occurrence,
  OccurrenceChange,
  Schedule,
  ScheduleRepeat,
  Weekday,
} from '@/entities/activity';
import { newSchedule, type Draft, type DraftSchedule } from './draft';

// 반복 회차 · 보강(서버 "쉬는 날과 회차 예외") 화면 계산: 저장된 일정 찾기, 회차 줄 만들기, 나눈 뒤의 새 규칙.
// 회차는 서버가 펼친 occurrences(오늘부터 92일)를 그대로 쓰고 화면이 규칙을 다시 펼치지 않는다

/** 저장된 일정 하나와 그 일정이 든 곳(기본 · 항목 · 일정그룹) */
export type SavedSchedule = {
  schedule: Schedule & { id: string };
  scope: string;
};

/** 활동의 저장된 일정 모두(기본 일정 → 구분 항목의 일정 → 일정그룹의 일정 차례) */
export function savedSchedules(activity: Activity): SavedSchedule[] {
  const out: SavedSchedule[] = [];
  const push = (schedules: Schedule[], scope: string) => {
    for (const schedule of schedules)
      if (schedule.id)
        out.push({ schedule: { ...schedule, id: schedule.id }, scope });
  };
  push(activity.schedules, '기본 일정');
  const trackName = new Map<string, string>();
  for (const group of activity.trackGroups)
    for (const track of group.tracks) {
      const name = `${group.name} · ${track.name}`;
      if (track.id) trackName.set(track.id, track.name);
      push(track.overrides.schedules, name);
    }
  for (const group of activity.scheduleGroups ?? [])
    push(
      group.schedules,
      `일정그룹 · ${group.trackIds.map((id) => trackName.get(id) ?? '항목').join(' + ')}`,
    );
  return out;
}

/** 회차 목록의 한 줄: 펼친 회차(바뀐 회차 포함)나 취소한 회차 */
export type OccurrenceRow =
  | {
      kind: 'occurrence';
      date: string;
      occurrence: Occurrence;
      change: OccurrenceChange | null;
    }
  | { kind: 'cancelled'; date: string; change: OccurrenceChange };

/**
 * 반복 일정 하나의 회차 줄: 서버가 펼친 회차와, 취소해 목록에서 빠진 회차(예외의 cancelled)를 날짜 순으로 섞는다.
 * 취소한 회차는 펼친 회차와 같은 기간(오늘부터 마지막 펼친 회차까지, 회차가 없으면 오늘부터 92일)만 보인다
 */
export function occurrenceRows(
  schedule: Schedule,
  today: string,
): OccurrenceRow[] {
  const occurrences = schedule.occurrences ?? [];
  const exceptions = schedule.exceptions ?? [];
  const changeOf = new Map(exceptions.map((e) => [e.date, e]));
  const rows: OccurrenceRow[] = occurrences.map((occurrence) => ({
    kind: 'occurrence',
    date: occurrence.from.date,
    occurrence,
    change: changeOf.get(occurrence.from.date) ?? null,
  }));
  const last = occurrences.at(-1)?.from.date ?? addDays(today, 92);
  for (const change of exceptions)
    if (change.cancelled && change.date >= today && change.date <= last)
      rows.push({ kind: 'cancelled', date: change.date, change });
  return rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** yyyy-MM-dd에 n일 더하기(달력 날짜만) */
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 오늘(서울)의 yyyy-MM-dd */
export const seoulToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(
    Date.now(),
  );

const WEEKDAYS: Weekday[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

export const weekdayOf = (date: string): Weekday =>
  WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];

/** "11월 23일 (월)". 올해(서울)가 아니면 연도를 붙인다("2027년 1월 4일 (월)") */
export function dayText(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = '일월화수목금토'[new Date(`${date}T00:00:00Z`).getUTCDay()];
  const year = String(y) !== seoulToday().slice(0, 4) ? `${y}년 ` : '';
  return `${year}${m}월 ${d}일 (${weekday})`;
}

/** "11월 23일 (월) 19:00~21:00", 끝 날짜가 다르면 "~ 11월 24일 (화) 10:00" */
export function momentText(from: DateTime, to: DateTime | null | undefined) {
  const start = `${dayText(from.date)}${from.time ? ` ${from.time}` : ''}`;
  if (!to) return start;
  if (to.date === from.date) return to.time ? `${start}~${to.time}` : start;
  return `${start} ~ ${dayText(to.date)}${to.time ? ` ${to.time}` : ''}`;
}

/** 바뀐 칸 요약: "제목 정규 세션(줌) · 시각 20:00~22:00 · 장소 … · 접속 링크 …" */
export function changeSummary(change: OccurrenceChange) {
  const place = change.place
    ? [change.place.name, change.place.short ?? change.place.address]
        .filter(Boolean)
        .join(' ')
    : '';
  const time =
    change.fromTime || change.toTime
      ? `${change.fromTime ?? '그대로'}~${change.toTime ?? '그대로'}`
      : '';
  return [
    change.title && `제목 ${change.title}`,
    time && `시각 ${time}`,
    place && `장소 ${place}`,
    change.onlineUrl && `접속 링크 ${change.onlineUrl}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** 초안에서 일정 id가 든 목록(기본 · 항목 · 일정그룹) */
export function draftListOf(
  draft: Draft,
  id: string,
): DraftSchedule[] | undefined {
  return [
    draft.schedules,
    ...draft.groups.flatMap((g) => g.tracks.map((t) => t.schedules)),
    ...draft.scheduleGroups.map((g) => g.schedules),
  ].find((list) => list.some((s) => s.id === id));
}

/** 활동의 저장된 일정 id 모두 */
export const scheduleIds = (activity: Activity) =>
  new Set(savedSchedules(activity).map((s) => s.schedule.id));

/** "이 일정부터" 뒤 새 일정의 규칙 입력. end의 keep은 서버가 나누며 정한 끝(원래 끝 · 남은 회차 수)을 그대로 둔다 */
export type RuleDraft = {
  frequency: ScheduleRepeat['frequency'];
  interval: string;
  weekdays: Weekday[];
  end: 'keep' | 'until' | 'count' | 'none';
  until: string;
  count: string;
};

export const ruleDraftOf = (repeat: ScheduleRepeat): RuleDraft => ({
  frequency: repeat.frequency,
  interval: String(repeat.interval),
  weekdays: repeat.weekdays ?? [],
  end: 'keep',
  until: repeat.until ?? '',
  count: repeat.count ? String(repeat.count) : '',
});

/** 규칙 입력을 그대로 두었는지(바꾸지 않으면 나누기만 한다) */
export const sameRule = (draft: RuleDraft, repeat: ScheduleRepeat) =>
  draft.end === 'keep' &&
  draft.frequency === repeat.frequency &&
  Number(draft.interval) === repeat.interval &&
  [...draft.weekdays].sort().join() ===
    [...(repeat.weekdays ?? [])].sort().join();

const INT = /^\d+$/;

/** 새 규칙의 문제(서버 400과 같은 규칙 가운데 화면이 바로 아는 것). 시작 날짜(나누는 날)가 첫 회차여야 한다 */
export function ruleProblems(draft: RuleDraft, start: string) {
  const problems: string[] = [];
  if (
    !INT.test(draft.interval) ||
    Number(draft.interval) < 1 ||
    Number(draft.interval) > 99
  )
    problems.push('간격은 1에서 99 사이로 넣어 주세요');
  if (
    draft.frequency === 'WEEKLY' &&
    draft.weekdays.length > 0 &&
    !draft.weekdays.includes(weekdayOf(start))
  )
    problems.push(
      '요일에 나누는 날의 요일을 넣어 주세요(그날이 새 일정의 첫 회차예요)',
    );
  if (draft.end === 'until' && (draft.until === '' || draft.until < start))
    problems.push('끝나는 날은 나누는 날과 같거나 뒤여야 해요');
  if (
    draft.end === 'count' &&
    (!INT.test(draft.count) ||
      Number(draft.count) < 1 ||
      Number(draft.count) > 999)
  )
    problems.push('횟수는 1에서 999 사이로 넣어 주세요');
  return problems;
}

/**
 * 나눈 뒤 서버가 만든 새 일정의 규칙(repeat)에 입력을 얹는다. 건너뛸 날은 서버가 옮겨 준 그대로 둔다.
 * 빈도를 바꾸면 매월 · 매년의 날과 달은 시작 날짜를 따르게 비운다
 */
export function applyRule(
  repeat: ScheduleRepeat,
  draft: RuleDraft,
): ScheduleRepeat {
  const changedFrequency = draft.frequency !== repeat.frequency;
  return {
    ...repeat,
    frequency: draft.frequency,
    interval: Number(draft.interval),
    weekdays:
      draft.frequency === 'WEEKLY' && draft.weekdays.length > 0
        ? WEEKDAYS.filter((d) => draft.weekdays.includes(d))
        : null,
    monthly: changedFrequency ? null : repeat.monthly,
    month: changedFrequency ? null : repeat.month,
    ...(draft.end === 'until' && { until: draft.until, count: null }),
    ...(draft.end === 'count' && { until: null, count: Number(draft.count) }),
    ...(draft.end === 'none' && { until: null, count: null }),
  };
}

/** 보강 일정 초안: 원래 일정의 장소 · 접속 링크를 이어받는 반복 없는 활동 일정 */
export function makeupSchedule(
  origin: DraftSchedule,
  input: { title: string; date: string; fromTime: string; toTime: string },
): DraftSchedule {
  return {
    ...newSchedule('ACTIVITY'),
    title: input.title.trim(),
    from: { date: input.date, time: input.fromTime },
    to: input.toTime
      ? { date: input.date, time: input.toTime }
      : { date: '', time: '' },
    place: origin.place,
    onlineUrl: origin.onlineUrl,
  };
}

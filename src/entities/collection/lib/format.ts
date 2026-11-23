import { fieldLabel, ITEM_STATUS_LABELS, ITEM_STATUSES } from './labels';
import type {
  CollectedActivity,
  CollectedField,
  CollectedMoment,
  CollectedRange,
  CollectedSchedule,
  CollectionPerson,
  ItemStatus,
  RunStats,
} from '../model/types';

const PHASE_LABELS = { SELECTION: '선발 단계', ACTIVITY: '활동 일정' } as const;
export const PHASES = ['SELECTION', 'ACTIVITY'] as const;
export const phaseLabel = (phase: keyof typeof PHASE_LABELS) =>
  PHASE_LABELS[phase];

/** 날짜와 시각 한 값("2026-11-20 17:00"). 시각을 모르면 날짜만 */
export const momentText = (moment: CollectedMoment | null | undefined) =>
  moment?.date ? `${moment.date}${moment.time ? ` ${moment.time}` : ''}` : '';

/** 기간 한 값("2026-11-01 09:00 ~ 2026-11-20 17:00"). 모두 비면 빈 글 */
export const rangeText = (range: CollectedRange | null | undefined) => {
  const from = momentText(range?.from);
  const to = momentText(range?.to);
  return from || to ? `${from || '?'} ~ ${to || '?'}` : '';
};

const scheduleText = (schedule: CollectedSchedule) =>
  [
    `[${PHASE_LABELS[schedule.phase] ?? schedule.phase}] ${schedule.title}`,
    schedule.dateLabel ? `(${schedule.dateLabel})` : '',
    rangeText(schedule),
    schedule.sourceUrl ? `원문 ${schedule.sourceUrl}` : '',
  ]
    .filter((part) => part !== '')
    .join(' ');

/** 칸 하나를 사람이 읽는 줄 목록으로(비면 빈 목록). 원본과 반영할 값을 견줄 때도 쓴다 */
export function fieldLines(
  activity: CollectedActivity,
  field: CollectedField,
): string[] {
  const text = (value: string | null | undefined) =>
    value && value.trim() !== '' ? [value] : [];
  switch (field) {
    case 'name':
      return text(activity.name);
    case 'recruitment':
      return text(rangeText(activity.recruitment));
    case 'period':
      return text(rangeText(activity.period));
    case 'place': {
      const place = activity.place;
      return [
        place?.name && `이름 ${place.name}`,
        place?.address && `주소 ${place.address}`,
        place?.short && `짧은 이름 ${place.short}`,
      ].filter((line): line is string => !!line);
    }
    case 'applyUrl':
      return text(activity.applyUrl);
    case 'officialUrl':
      return text(activity.officialUrl);
    case 'description':
      return [
        ...text(activity.description),
        ...(activity.description && activity.descriptionSourceUrl
          ? [`원문 ${activity.descriptionSourceUrl}`]
          : []),
      ];
    case 'eligibility':
      return (activity.eligibility ?? []).filter((line) => line.trim() !== '');
    case 'preferredEligibility':
      return (activity.preferredEligibility ?? []).filter(
        (line) => line.trim() !== '',
      );
    case 'fee':
      return text(activity.fee);
    case 'benefits':
      return (activity.benefits ?? []).filter((line) => line.trim() !== '');
    case 'schedules':
      return (activity.schedules ?? []).map(scheduleText);
  }
}

/** 두 값에서 줄 목록이 다른 칸들(견주기용이라 글은 공백만 정리해 본다) */
export function differingFields(
  a: CollectedActivity,
  b: CollectedActivity,
  fields: readonly CollectedField[],
): CollectedField[] {
  const flat = (activity: CollectedActivity, field: CollectedField) =>
    fieldLines(activity, field)
      .map((line) => line.normalize('NFC').replace(/\s+/g, ' ').trim())
      .join('\n');
  return fields.filter((field) => flat(a, field) !== flat(b, field));
}

/** "모집 기간, 장소"처럼 칸 이름을 쉼표로 이은 글 */
export const fieldList = (fields: readonly string[]) =>
  fields.map(fieldLabel).join(', ');

const number = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const count = (value: number) => value.toLocaleString('ko-KR');

/** 밀리초를 "45초" · "1분 23초"로 */
export function duration(ms: number) {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}초`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}분 ${seconds % 60}초`;
}

const TOOL_LABELS: Record<string, string> = {
  fetch_page: '페이지 받기',
  submit_activity: '제출',
  submit_candidate: '후보 제출',
  finish: '끝내기',
};
export const toolLabel = (name: string) => TOOL_LABELS[name] ?? name;

// 서버가 문서로 정한 키(docs/api/collection.md "실행 stats"). 나머지 스칼라 값은 이름 그대로 뒤에 보인다
const KNOWN_STATS = new Set([
  'turns',
  'costUsd',
  'stopReason',
  'maxTurnsHit',
  'pages',
  'durationMs',
  'usage',
  'calls',
  'evidence',
  'renderedPages',
]);

/** 실행 stats를 (이름, 값) 쌍으로. 없는 키는 건너뛴다(Claude 실행이 실패하면 turns · costUsd · usage가 없다) */
export function statEntries(
  stats: RunStats | null,
): { label: string; value: string }[] {
  if (!stats) return [];
  const entries: { label: string; value: string }[] = [];
  if (number(stats.turns))
    entries.push({
      label: '차례 수',
      value: stats.maxTurnsHit ? `${stats.turns} (한도)` : String(stats.turns),
    });
  if (number(stats.costUsd))
    entries.push({ label: '비용', value: `US$${stats.costUsd.toFixed(4)}` });
  if (typeof stats.stopReason === 'string' && stats.stopReason !== '')
    entries.push({ label: '끝난 까닭', value: stats.stopReason });
  if (number(stats.pages))
    entries.push({ label: '받은 페이지', value: `${stats.pages}쪽` });
  if (number(stats.durationMs))
    entries.push({ label: '걸린 시간', value: duration(stats.durationMs) });
  if (number(stats.renderedPages))
    entries.push({
      label: '브라우저로 그린 페이지',
      value: `${stats.renderedPages}쪽`,
    });
  const evidence = stats.evidence;
  if (evidence && typeof evidence === 'object')
    entries.push({
      label: '근거 구절 대조',
      value: [
        `확인 ${evidence.verified ?? 0}`,
        `미확인 ${evidence.unverified ?? 0}`,
        `다시 냄 ${evidence.retried ?? 0}`,
      ].join(' · '),
    });
  const usage = stats.usage;
  if (usage && typeof usage === 'object') {
    const tokens = [
      number(usage.inputTokens) && `입력 ${count(usage.inputTokens)}`,
      number(usage.outputTokens) && `출력 ${count(usage.outputTokens)}`,
    ].filter((part): part is string => !!part);
    if (tokens.length > 0)
      entries.push({ label: '토큰', value: tokens.join(' · ') });
    const cache = [
      number(usage.cacheReadInputTokens) &&
        usage.cacheReadInputTokens > 0 &&
        `읽음 ${count(usage.cacheReadInputTokens)}`,
      number(usage.cacheCreationInputTokens) &&
        usage.cacheCreationInputTokens > 0 &&
        `만듦 ${count(usage.cacheCreationInputTokens)}`,
    ].filter((part): part is string => !!part);
    if (cache.length > 0)
      entries.push({ label: '캐시 토큰', value: cache.join(' · ') });
    if (number(usage.webSearchRequests) && usage.webSearchRequests > 0)
      entries.push({
        label: '웹 검색',
        value: `${usage.webSearchRequests}회`,
      });
  }
  if (Array.isArray(stats.calls))
    entries.push({ label: '도구 호출', value: `${stats.calls.length}회` });
  for (const [key, value] of Object.entries(stats)) {
    if (KNOWN_STATS.has(key)) continue;
    if (value === null || value === undefined || typeof value === 'object')
      continue;
    entries.push({ label: key, value: String(value) });
  }
  return entries;
}

/** 도구 호출 기록을 "페이지 받기 https://… 받음"처럼 한 줄씩 */
export function runCallLines(stats: RunStats | null): string[] {
  if (!stats || !Array.isArray(stats.calls)) return [];
  return stats.calls.map((call) =>
    [toolLabel(call.name), call.url, call.result]
      .filter((part) => !!part)
      .join(' '),
  );
}

/** 실행이 올린 결과의 상태별 수를 "확인 대기 2 · 반영함 1"로(없으면 빈 글) */
export function itemCountsText(
  counts: Partial<Record<ItemStatus, number>> | null | undefined,
) {
  return ITEM_STATUSES.filter((status) => (counts?.[status] ?? 0) > 0)
    .map((status) => `${ITEM_STATUS_LABELS[status]} ${counts?.[status]}`)
    .join(' · ');
}

/** 기록의 사람을 "도윤 (@doyun)"으로. 프로필이 없거나 탈퇴했으면 id 앞 8자와 함께 알린다. 사람이 없으면 null */
export function personLabel(person: CollectionPerson | null | undefined) {
  if (!person) return null;
  if (person.name && person.handle) return `${person.name} (@${person.handle})`;
  if (person.name) return person.name;
  if (person.handle) return `@${person.handle}`;
  return `알 수 없는 회원 (${person.id.slice(0, 8)})`;
}

/** 0~1 비율을 "85.5%"로(소수 한 자리, 정수면 소수 없이) */
export const percent = (value: number) =>
  `${Number((value * 100).toFixed(1))}%`;

/** 비율 두 값의 차이를 "+5%p" · "-2.5%p" · "변화 없음"으로 */
export function pointDelta(before: number, after: number) {
  const delta = Number(((after - before) * 100).toFixed(1));
  if (delta === 0) return '변화 없음';
  return `${delta > 0 ? '+' : ''}${delta}%p`;
}

/** http(s) 주소만 링크로 연다(수집한 글이라 javascript: 같은 것을 막는다). 아니면 null */
export function safeHref(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/** 정답 견줌의 값(JSON 그대로)을 칸 모양으로 읽어 줄 목록으로 */
export function correctionLines(
  base: CollectedActivity,
  field: CollectedField,
  value: unknown,
): string[] {
  return fieldLines({ ...base, [field]: value } as CollectedActivity, field);
}

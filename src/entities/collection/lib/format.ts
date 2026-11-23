import { fieldLabel } from './labels';
import type {
  CollectedActivity,
  CollectedField,
  CollectedMoment,
  CollectedRange,
  CollectedSchedule,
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

// 실행의 stats는 배치가 정하는 자유 모양이라 흔한 이름만 풀어 쓰고 나머지는 이름 그대로 보인다
const STAT_LABELS: [RegExp, string][] = [
  [/^(turns?|num_?turns|numTurns|steps?)$/i, '차례 수'],
  [/^(cost|cost_?usd|costUsd|total_?cost(_?usd)?|totalCostUsd)$/i, '비용'],
  [
    /^(stop_?reason|stopReason|end_?reason|endReason|finish_?reason|terminal_?reason|subtype)$/i,
    '끝난 까닭',
  ],
];

/** 실행 stats의 스칼라 값을 (이름, 값) 쌍으로 */
export function statEntries(
  stats: Record<string, unknown> | null,
): { label: string; value: string }[] {
  if (!stats) return [];
  return Object.entries(stats).flatMap(([key, value]) => {
    if (value === null || value === undefined || typeof value === 'object')
      return [];
    const known = STAT_LABELS.find(([pattern]) => pattern.test(key));
    const isCost = known?.[1] === '비용' && typeof value === 'number';
    return [
      {
        label: known?.[1] ?? key,
        value: isCost ? `US$${value.toFixed(4)}` : String(value),
      },
    ];
  });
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

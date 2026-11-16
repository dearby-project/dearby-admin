import { STAGE_ROLE_LABELS } from '@/entities/activity';
import type { Draft, DraftGroup, DraftSchedule } from './draft';

// 일정그룹 · 선발 단계 · 구분의 방식 규칙(서버 활동 API "일정그룹" · "선발 단계" · "구분의 방식").
// 서버도 400으로 막는 것 가운데 화면이 저장 전에 알 수 있는 것을 센다

/** 선발 단계 한도(서버와 같다) */
export const STAGE_MAX = 5;

/**
 * 일정 목록 하나(일정그룹)와 그 대상: 구분 key → 붙인 항목 key.
 * 다른 구분끼리는 "그리고", 같은 구분끼리는 "또는". 대상이 비면(기본 일정) 모두다
 */
export type ScheduleList = {
  kind: 'base' | 'track' | 'group';
  key: string;
  schedules: DraftSchedule[];
  target: Map<string, Set<string>>;
};

/** 항목 key → 그 항목이 든 구분 */
export const groupOfTrack = (draft: Draft) =>
  new Map(
    draft.groups.flatMap((group) =>
      group.tracks.map((track) => [track.key, group] as const),
    ),
  );

/** 일정그룹에 붙인 항목 가운데 아직 초안에 있는 것(지운 항목은 빼고 본다) */
export const liveTrackKeys = (draft: Draft, trackKeys: string[]) => {
  const groups = groupOfTrack(draft);
  return trackKeys.filter((key) => groups.has(key));
};

export function scheduleLists(draft: Draft): ScheduleList[] {
  const groups = groupOfTrack(draft);
  const targetOf = (keys: string[]) => {
    const target = new Map<string, Set<string>>();
    for (const key of keys) {
      const group = groups.get(key);
      if (!group) continue;
      const set = target.get(group.key) ?? new Set<string>();
      set.add(key);
      target.set(group.key, set);
    }
    return target;
  };
  return [
    {
      kind: 'base',
      key: 'base',
      schedules: draft.schedules,
      target: new Map(),
    },
    ...draft.groups.flatMap((group) =>
      group.tracks.map((track) => ({
        kind: 'track' as const,
        key: track.key,
        schedules: track.schedules,
        target: targetOf([track.key]),
      })),
    ),
    ...draft.scheduleGroups.map((group) => ({
      kind: 'group' as const,
      key: group.key,
      schedules: group.schedules,
      target: targetOf(group.trackKeys),
    })),
  ];
}

/** 두 대상에 함께 맞는 사람이 있을 수 있는지: 둘 다 붙인 구분마다 겹치는 항목이 있어야 한다 */
export function overlaps(a: ScheduleList, b: ScheduleList) {
  for (const [group, tracks] of a.target) {
    const other = b.target.get(group);
    if (other && ![...tracks].some((track) => other.has(track))) return false;
  }
  return true;
}

/** 일정그룹 이름: 붙인 항목 이름을 " + "로(같은 구분끼리 또는, 다른 구분끼리 그리고) */
export function scheduleGroupLabel(draft: Draft, trackKeys: string[]) {
  const groups = groupOfTrack(draft);
  const names = liveTrackKeys(draft, trackKeys).map(
    (key) =>
      groups
        .get(key)
        ?.tracks.find((t) => t.key === key)
        ?.name.trim() || '항목',
  );
  return names.length > 0 ? names.join(' + ') : '항목 없음';
}

/** 선발 과정 일정이 든 일정그룹에는 지원할 때 고르는 구분의 항목만, 골라 담기는 어디에도 붙일 수 없다 */
export function canAttach(group: DraftGroup, hasSelection: boolean) {
  if (group.mode === 'PICK') return false;
  return !hasSelection || group.mode === 'APPLY';
}

const normalized = (name: string) => name.trim().normalize('NFC').toLowerCase();

/** 선발 단계 · 일정그룹 · 구분의 방식 규칙을 어긴 곳(저장을 막는다) */
export function scheduleRuleProblems(draft: Draft): string[] {
  const problems: string[] = [];
  const groups = groupOfTrack(draft);
  const lists = scheduleLists(draft);

  // 선발 단계
  if (draft.stages.length > 0) {
    if (draft.stages.some((stage) => stage.name.trim() === ''))
      problems.push('선발 단계마다 이름을 넣어 주세요');
    const names = draft.stages
      .map((stage) => normalized(stage.name))
      .filter(Boolean);
    if (new Set(names).size !== names.length)
      problems.push('선발 단계끼리 이름이 겹치지 않게 해 주세요');
    const stageKeys = new Set(draft.stages.map((stage) => stage.key));
    const selection = lists.flatMap((list) =>
      list.schedules
        .filter((s) => s.phase === 'SELECTION')
        .map((schedule) => ({ list, schedule })),
    );
    if (
      selection.some(
        ({ schedule }) => !schedule.stage || !stageKeys.has(schedule.stage.key),
      )
    )
      problems.push(
        '선발 단계를 적으면 선발 과정 일정마다 단계와 역할을 골라 주세요',
      );
    // 같은 단계의 같은 역할이 한 사람에게 둘 이상 맞을 수 없다
    const seen = new Set<string>();
    selection.forEach((a, i) =>
      selection.slice(i + 1).forEach((b) => {
        const x = a.schedule.stage;
        const y = b.schedule.stage;
        if (!x || !y || x.key !== y.key || x.role !== y.role) return;
        if (a.list !== b.list && !overlaps(a.list, b.list)) return;
        const id = `${x.key}-${x.role}`;
        if (seen.has(id)) return;
        seen.add(id);
        const stage = draft.stages.find((s) => s.key === x.key);
        problems.push(
          `${stage?.name.trim() || '이름 없는 단계'} ${STAGE_ROLE_LABELS[x.role]} 일정이 한 사람에게 둘 이상 보여요: ${a.schedule.title.trim() || '제목 없음'} · ${b.schedule.title.trim() || '제목 없음'}`,
        );
      }),
    );
  }

  // 항목 하나의 일정: 골라 담기 구분에는 넣을 수 없고, 호스트가 배정하는 구분에는 활동 일정만
  for (const group of draft.groups) {
    if (group.mode === 'PICK' && group.tracks.some((t) => t.schedules.length))
      problems.push(
        `${group.name.trim() || '이름 없는 묶음'}: 골라 담기 구분의 항목에는 일정을 넣을 수 없어요`,
      );
    if (
      group.mode === 'ASSIGN' &&
      group.tracks.some((t) => t.schedules.some((s) => s.phase === 'SELECTION'))
    )
      problems.push(
        `${group.name.trim() || '이름 없는 묶음'}: 호스트가 배정하는 구분의 항목에는 활동 일정만 넣어요`,
      );
  }

  // 여러 항목을 붙인 일정그룹
  for (const group of draft.scheduleGroups) {
    const keys = liveTrackKeys(draft, group.trackKeys);
    const label = scheduleGroupLabel(draft, group.trackKeys);
    if (keys.length < 2)
      problems.push(
        `일정그룹(${label})에 항목을 둘 이상 붙여 주세요. 하나면 그 항목의 일정에 넣어요`,
      );
    const tracks = keys.map((key) => ({
      group: groups.get(key)!,
      track: groups.get(key)!.tracks.find((t) => t.key === key)!,
    }));
    if (tracks.some(({ track }) => !track.id))
      problems.push(
        `일정그룹(${label}): 저장하지 않은 항목은 활동을 먼저 저장한 뒤 붙여 주세요`,
      );
    const hasSelection = group.schedules.some((s) => s.phase === 'SELECTION');
    if (tracks.some(({ group: g }) => !canAttach(g, hasSelection)))
      problems.push(
        hasSelection
          ? `일정그룹(${label}): 선발 과정 일정이 있으면 지원할 때 고르는 구분의 항목만 붙여요`
          : `일정그룹(${label}): 골라 담기 구분의 항목은 붙일 수 없어요`,
      );
  }
  return problems;
}

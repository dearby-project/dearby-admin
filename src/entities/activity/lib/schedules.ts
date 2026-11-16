import type { Activity, Schedule } from '../model/types';

/** 활동의 저장된 일정 하나와 그 일정이 딸린 곳 */
export type ScheduleEntry = {
  id: string;
  schedule: Schedule;
  /** 어디에 딸린 일정인지: 기본 일정이면 null, 구분 항목이면 "캠퍼스 · 서울", 일정그룹이면 "일정그룹 · 서울 + AI" */
  owner: string | null;
};

/**
 * 활동의 저장된 일정 모두(서버 allSchedules와 같은 범위): 기본 일정 → 구분 항목의 일정 → 일정그룹의 일정.
 * 반복 일정은 회차가 아니라 일정 하나다. id가 없는 일정(저장 전)은 없다
 */
export function scheduleEntries(activity: Activity): ScheduleEntry[] {
  const trackNames = new Map(
    activity.trackGroups.flatMap((group) =>
      group.tracks.flatMap((track) =>
        track.id ? [[track.id, track.name] as const] : [],
      ),
    ),
  );
  const one = (schedule: Schedule, owner: string | null): ScheduleEntry[] =>
    schedule.id ? [{ id: schedule.id, schedule, owner }] : [];
  return [
    ...activity.schedules.flatMap((s) => one(s, null)),
    ...activity.trackGroups.flatMap((group) =>
      group.tracks.flatMap((track) =>
        track.overrides.schedules.flatMap((s) =>
          one(s, `${group.name} · ${track.name}`),
        ),
      ),
    ),
    ...(activity.scheduleGroups ?? []).flatMap((group) =>
      group.schedules.flatMap((s) =>
        one(
          s,
          `일정그룹 · ${group.trackIds.map((id) => trackNames.get(id) ?? '지운 항목').join(' + ')}`,
        ),
      ),
    ),
  ];
}

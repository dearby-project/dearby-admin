import {
  changeOccurrence,
  getActivity,
  restoreOccurrence,
  setMakeup,
  splitSchedule,
  updateActivity,
  useRefreshActivities,
  useRefreshHolidays,
  type Activity,
  type OccurrenceChangeInput,
} from '@/entities/activity';
import { toDraft, toInput, type DraftTrackSchedule } from '../lib/draft';
import {
  applyRule,
  draftListOf,
  makeupSchedule,
  scheduleIds,
  type RuleDraft,
} from '../lib/occurrences';
import type { ActivityForm } from './useActivityForm';

/** 나눈 뒤 새 일정에 얹을 것: 새 반복 규칙, 새 시작 · 끝 시각(시각이 있는 일정만) */
export type SplitPatch = {
  rule: RuleDraft | null;
  fromTime: string | null;
  toTime: string | null;
};

/** 두 단계 가운데 앞 단계만 된 실패(나눴지만 새 규칙을 못 얹음, 일정을 더했지만 보강 표시를 못 함) */
export class PartialError extends Error {
  constructor(
    readonly done: string,
    readonly reason: unknown,
    /** 다시 할 대상(새 일정 id) */
    readonly scheduleId: string,
  ) {
    super(done);
  }
}

/**
 * 회차 예외 · 나누기 · 보강(서버 "쉬는 날과 회차 예외"). 모두 활동 본문과 따로 된 주소다.
 * 나누기 · 보강 더하기는 활동의 일정 목록을 바꾸므로 지금 서버 값을 받아 본문을 만들고, 끝나면 그 값으로 폼을 다시 만든다
 * (옛 초안으로 저장하면 새 일정이 지워지고 원래 일정의 끝이 되돌아간다). 그래서 저장하지 않은 고친 내용이 있으면 막는다
 */
export function useScheduleChanges(activity: Activity, form: ActivityForm) {
  const refreshActivities = useRefreshActivities();
  const refreshHolidays = useRefreshHolidays(activity.id);
  const refresh = () => Promise.all([refreshActivities(), refreshHolidays()]);

  /** 지금 서버 값의 schedule에 patch를 얹어 활동을 고친다 */
  const patchSchedule = async (scheduleId: string, patch: SplitPatch) => {
    const fresh = await getActivity(activity.id);
    const draft = toDraft(fresh);
    const target = draftListOf(draft, scheduleId)?.find(
      (s) => s.id === scheduleId,
    );
    if (!target) return fresh;
    if (patch.rule && target.repeat)
      target.repeat = applyRule(target.repeat, patch.rule);
    if (patch.fromTime !== null) target.from.time = patch.fromTime;
    if (patch.toTime !== null && target.to.date !== '')
      target.to.time = patch.toTime;
    return updateActivity(activity.id, toInput(draft, fresh.programId));
  };

  const hasPatch = (patch: SplitPatch) =>
    patch.rule !== null || patch.fromTime !== null || patch.toTime !== null;

  return {
    change: async (scheduleId: string, input: OccurrenceChangeInput) => {
      await changeOccurrence(scheduleId, input);
      await refresh();
    },
    restore: async (scheduleId: string, date: string) => {
      await restoreOccurrence(scheduleId, date);
      await refresh();
    },
    toggleMakeup: async (scheduleId: string, on: boolean) => {
      await setMakeup(scheduleId, on);
      await refresh();
    },
    /** "이 일정부터": 나눈 뒤 새 일정에 규칙 · 시각을 얹는다. 얹다 실패하면 나눈 결과로 폼을 맞추고 PartialError */
    split: async (scheduleId: string, date: string, patch: SplitPatch) => {
      const { newScheduleId } = await splitSchedule(scheduleId, date);
      if (!hasPatch(patch)) {
        form.reset(await getActivity(activity.id));
        await refresh();
        return;
      }
      try {
        form.reset(await patchSchedule(newScheduleId, patch));
      } catch (error) {
        form.reset(await getActivity(activity.id).catch(() => activity));
        await refresh();
        throw new PartialError(
          '나눴지만 새 일정의 규칙 · 시각은 저장하지 못했어요',
          error,
          newScheduleId,
        );
      }
      await refresh();
    },
    /** 나눈 뒤 실패한 규칙 · 시각만 다시 얹기 */
    patch: async (scheduleId: string, patch: SplitPatch) => {
      form.reset(await patchSchedule(scheduleId, patch));
      await refresh();
    },
    /** 보강 일정 더하기: 원래 일정 바로 뒤에 반복 없는 일정을 더해 저장한 뒤 보강으로 표시한다 */
    addMakeup: async (
      originId: string,
      input: { title: string; date: string; fromTime: string; toTime: string },
    ) => {
      const fresh = await getActivity(activity.id);
      const draft = toDraft(fresh);
      const list = draftListOf(draft, originId);
      const index = list?.findIndex((s) => s.id === originId) ?? -1;
      if (!list || index < 0)
        throw new Error(
          '원래 일정을 찾지 못했어요. 새로 고친 뒤 다시 시도해 주세요',
        );
      // 항목 일정 목록에도 들어갈 수 있게 대신하기 없음(replaces null)을 붙여 둔다(기본 일정 본문에는 실리지 않는다)
      const item: DraftTrackSchedule = {
        ...makeupSchedule(list[index], input),
        replaces: null,
      };
      list.splice(index + 1, 0, item);
      const saved = await updateActivity(
        activity.id,
        toInput(draft, fresh.programId),
      );
      const before = scheduleIds(fresh);
      const newId = [...scheduleIds(saved)].find((id) => !before.has(id));
      if (!newId) {
        form.reset(saved);
        await refresh();
        return;
      }
      try {
        await setMakeup(newId, true);
      } catch (error) {
        form.reset(saved);
        await refresh();
        throw new PartialError(
          '일정은 더했지만 보강 표시는 하지 못했어요. 아래 보강 표시에서 다시 켜 주세요',
          error,
          newId,
        );
      }
      form.reset(await getActivity(activity.id));
      await refresh();
    },
  };
}

export type ScheduleChanges = ReturnType<typeof useScheduleChanges>;

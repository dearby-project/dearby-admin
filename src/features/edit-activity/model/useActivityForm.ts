import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import {
  createActivity,
  updateActivity,
  useRefreshActivities,
  type Activity,
  type SchedulePhase,
} from '@/entities/activity';
import { useRefreshPrograms } from '@/entities/program';
import {
  conflicts,
  emptyDraft,
  newGroup,
  newKey,
  newSchedule,
  newTrack,
  toDraft,
  toInput,
  type Draft,
  type DraftSchedule,
  type DraftTrack,
} from '../lib/draft';

/** 일정 편집기의 보기: 기본 일정이나 항목 하나(그 항목의 일정) */
export type ScheduleView = { kind: 'base' } | { kind: 'track'; key: string };

const COORD = /^-?\d+(\.\d+)?$/;
const INT = /^\d+$/;

/** 저장을 막는 문제(서버도 400으로 막는 것 가운데 화면에서 바로 알 수 있는 것). 그 밖은 서버 안내를 그대로 보인다 */
function problemsOf(draft: Draft) {
  const problems: string[] = [];
  if (draft.name.trim() === '') problems.push('이름을 넣어 주세요');
  const place = [
    draft.place,
    ...draft.groups.flatMap((g) =>
      g.tracks
        .filter((t) => t.overrides.on.place)
        .map((t) => t.overrides.place),
    ),
  ];
  if (
    place.some(
      (p) =>
        (p.lat.trim() === '') !== (p.lng.trim() === '') ||
        (p.lat.trim() !== '' &&
          (!COORD.test(p.lat.trim()) || !COORD.test(p.lng.trim()))),
    )
  )
    problems.push('좌표는 위도 · 경도를 함께 숫자로 넣어 주세요');
  const schedules: DraftSchedule[] = [
    ...draft.schedules,
    ...draft.groups.flatMap((g) => g.tracks.flatMap((t) => t.schedules)),
  ];
  if (schedules.some((s) => s.title.trim() === ''))
    problems.push('일정마다 제목을 넣어 주세요');
  if (
    schedules.some((s) =>
      s.undated ? s.dateLabel.trim() === '' : s.from.date === '',
    )
  )
    problems.push('일정마다 날짜를 넣거나 날짜 미정 글자를 넣어 주세요');
  if (schedules.some((s) => s.options.some((o) => o.label.trim() === '')))
    problems.push('상태마다 이름을 넣어 주세요');
  if (
    draft.groups.some(
      (g) => g.name.trim() === '' || g.tracks.some((t) => t.name.trim() === ''),
    )
  )
    problems.push('구분 묶음과 항목마다 이름을 넣어 주세요');
  if (draft.joinMode !== 'EXTERNAL') {
    const capacity = draft.capacity.trim();
    const min = draft.minParticipants.trim();
    if ((capacity && !INT.test(capacity)) || (min && !INT.test(min)))
      problems.push('정원 · 최소 인원은 숫자로 넣어 주세요');
    else if (capacity && min && Number(min) > Number(capacity))
      problems.push('최소 인원은 정원보다 클 수 없어요');
  }
  return problems;
}

/** 초안을 고치는 함수(복사본을 받아 바꾼다) */
type Edit = (mutate: (draft: Draft) => void) => void;

/**
 * 활동 만들기 · 고치기 폼의 상태와 저장. editing을 주면 고치기(전체 바꾸기), 아니면 programId 프로그램에 만들기.
 * 저장하면 응답으로 초안을 다시 만든다: 새로 만든 일정 · 묶음 · 항목이 id를 받아야 다음 고치기에서 그 행이 남는다
 */
export function useActivityForm({
  programId,
  editing,
  onCreated,
}: {
  programId: string;
  editing?: Activity;
  onCreated: (activity: Activity) => void;
}) {
  const [draft, setDraft] = useState<Draft>(() =>
    editing ? toDraft(editing) : emptyDraft(),
  );
  const [view, setView] = useState<ScheduleView>({ kind: 'base' });
  const refreshActivities = useRefreshActivities();
  const refreshPrograms = useRefreshPrograms();

  const edit: Edit = (mutate) =>
    setDraft((current) => {
      const next = structuredClone(current);
      mutate(next);
      return next;
    });

  const findTrack = (d: Draft, key: string): DraftTrack | undefined =>
    d.groups.flatMap((g) => g.tracks).find((t) => t.key === key);

  const save = useMutation({
    mutationFn: () => {
      const input = toInput(draft, programId);
      return editing
        ? updateActivity(editing.id, input)
        : createActivity(input);
    },
    onSuccess: async (activity) => {
      await Promise.all([refreshActivities(), refreshPrograms()]);
      toast(editing ? '활동을 고쳤어요' : '활동을 만들었어요');
      if (editing) {
        setDraft(toDraft(activity));
        // 지금 보던 항목이 응답에서 새 key(서버 id)를 받으면 그 항목을 계속 보인다
        if (view.kind === 'track') {
          const index = draft.groups
            .flatMap((g) => g.tracks)
            .findIndex((t) => t.key === view.key);
          const track = activity.trackGroups.flatMap((g) => g.tracks)[index];
          setView(
            track?.id ? { kind: 'track', key: track.id } : { kind: 'base' },
          );
        }
      } else onCreated(activity);
    },
  });

  const problems = problemsOf(draft);
  const valid = problems.length === 0;
  const viewTrack =
    view.kind === 'track' ? findTrack(draft, view.key) : undefined;

  return {
    editing: Boolean(editing),
    draft,
    edit,
    problems,
    conflicts: conflicts(draft),
    valid,
    save,
    submit: () => {
      if (valid && !save.isPending) save.mutate();
    },
    /** 일정 편집기의 보기. 보던 항목을 지웠으면 기본으로 */
    view: viewTrack ? view : ({ kind: 'base' } as ScheduleView),
    viewTrack,
    setView,
    schedules: {
      /** 지금 보기(기본 · 항목)에 일정 더하기 */
      add: (phase: SchedulePhase) =>
        edit((d) => {
          if (view.kind === 'base' || !viewTrack)
            return void d.schedules.push(newSchedule(phase));
          findTrack(d, view.key)?.schedules.push({
            ...newSchedule(phase),
            replaces: null,
          });
        }),
      /** 기본 일정을 빼면 그것을 대신하던 항목 일정은 더하는 일정이 된다 */
      removeBase: (key: string) =>
        edit((d) => {
          d.schedules = d.schedules.filter((s) => s.key !== key);
          for (const track of d.groups.flatMap((g) => g.tracks))
            for (const schedule of track.schedules)
              if (schedule.replaces === key) schedule.replaces = null;
        }),
    },
    groups: {
      add: () => edit((d) => void d.groups.push(newGroup())),
      addTrack: (groupKey: string) =>
        edit(
          (d) =>
            void d.groups
              .find((g) => g.key === groupKey)
              ?.tracks.push(newTrack()),
        ),
    },
    newKey,
  };
}

export type ActivityForm = ReturnType<typeof useActivityForm>;

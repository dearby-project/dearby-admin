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
  endsBefore,
  move,
  neighborKey,
  newGroup,
  newOption,
  newSchedule,
  newTrack,
  toDraft,
  toInput,
  type Draft,
  type DraftDateTime,
  type DraftSchedule,
  type DraftTrack,
  type OverrideField,
} from '../lib/draft';

/** 일정 편집기의 보기: 기본 일정이나 항목 하나(그 항목의 일정) */
export type ScheduleView = { kind: 'base' } | { kind: 'track'; key: string };

const COORD = /^-?\d+(\.\d+)?$/;
const INT = /^\d+$/;
/** 일정 하나의 상태 선택지 한도(서버와 같다) */
export const OPTION_MAX = 10;

/** 같은 이름이 둘 이상인지(서버처럼 앞뒤 공백 · 대소문자 무시, NFC). 빈 이름은 따로 막으니 세지 않는다 */
const hasDuplicate = (names: string[]) => {
  const filled = names
    .map((name) => name.trim().normalize('NFC').toLowerCase())
    .filter(Boolean);
  return new Set(filled).size !== filled.length;
};

/** 저장을 막는 문제(서버도 400으로 막는 것 가운데 화면에서 바로 알 수 있는 것). 그 밖은 서버 안내를 그대로 보인다 */
function problemsOf(draft: Draft) {
  const problems: string[] = [];
  const tracks = draft.groups.flatMap((g) => g.tracks);
  if (draft.name.trim() === '') problems.push('이름을 넣어 주세요');
  const ranges = [
    draft.recruitment,
    draft.period,
    ...tracks
      .filter((t) => t.overrides.on.period)
      .map((t) => t.overrides.period),
  ];
  if (ranges.some((r) => endsBefore(r.from, r.to)))
    problems.push('기간의 끝이 시작보다 앞서요');
  const place = [
    draft.place,
    ...tracks.filter((t) => t.overrides.on.place).map((t) => t.overrides.place),
  ];
  if (
    place.some(
      (p) =>
        (p.lat.trim() === '') !== (p.lng.trim() === '') ||
        (p.lat.trim() !== '' &&
          (!COORD.test(p.lat.trim()) ||
            !COORD.test(p.lng.trim()) ||
            Math.abs(Number(p.lat)) > 90 ||
            Math.abs(Number(p.lng)) > 180)),
    )
  )
    problems.push(
      '좌표는 위도(-90~90) · 경도(-180~180)를 함께 숫자로 넣어 주세요',
    );
  const schedules: DraftSchedule[] = [
    ...draft.schedules,
    ...tracks.flatMap((t) => t.schedules),
  ];
  const dated = schedules.filter((s) => !s.undated);
  if (schedules.some((s) => s.title.trim() === ''))
    problems.push('일정마다 제목을 넣어 주세요');
  if (
    schedules.some((s) =>
      s.undated ? s.dateLabel.trim() === '' : s.from.date === '',
    )
  )
    problems.push('일정마다 날짜를 넣거나 날짜 미정 글자를 넣어 주세요');
  if (dated.some((s) => endsBefore(s.from, s.to)))
    problems.push('일정의 끝이 시작보다 앞서요');
  // 끝이 있는 일정은 하루 종일(두 시각 없음)이거나 시각이 있는 일정(두 시각 다)이다
  if (
    dated.some(
      (s) => s.to.date !== '' && (s.from.time === '') !== (s.to.time === ''),
    )
  )
    problems.push(
      '끝이 있는 일정은 시작 · 끝 시각을 함께 넣거나 함께 비워 주세요',
    );
  // 선택지는 선발 과정의 일정에만 저장한다(활동 일정으로 바꾼 일정의 선택지는 보내지 않는다)
  if (
    schedules.some(
      (s) =>
        s.phase === 'SELECTION' && s.options.some((o) => o.label.trim() === ''),
    )
  )
    problems.push('상태마다 이름을 넣어 주세요');
  if (
    draft.groups.some(
      (g) => g.name.trim() === '' || g.tracks.some((t) => t.name.trim() === ''),
    )
  )
    problems.push('구분 묶음과 항목마다 이름을 넣어 주세요');
  if (
    hasDuplicate(draft.groups.map((g) => g.name)) ||
    draft.groups.some((g) => hasDuplicate(g.tracks.map((t) => t.name)))
  )
    problems.push(
      '묶음끼리, 같은 묶음의 항목끼리 이름이 겹치지 않게 해 주세요',
    );
  // 여러 항목을 붙인 일정그룹은 저장된 항목을 가리킨다(빼면 서버 400). 이 화면은 그 그룹을 고치지 않으니 항목을 빼지 못하게 알린다
  const trackIds = new Set(tracks.map((t) => t.id));
  if (
    draft.scheduleGroups.some((g) => g.trackIds.some((id) => !trackIds.has(id)))
  )
    problems.push('여러 항목을 붙인 일정그룹에 든 항목은 뺄 수 없어요');
  if (draft.joinMode !== 'EXTERNAL') {
    const capacity = draft.capacity.trim();
    const min = draft.minParticipants.trim();
    if ((capacity && !INT.test(capacity)) || (min && !INT.test(min)))
      problems.push('정원 · 최소 인원은 숫자로 넣어 주세요');
    else if (capacity && (Number(capacity) < 1 || Number(capacity) > 10000))
      problems.push('정원은 1에서 10000 사이로 넣어 주세요');
    else if (min && Number(min) < 1)
      problems.push('최소 인원은 1 이상으로 넣어 주세요');
    else if (capacity && min && Number(min) > Number(capacity))
      problems.push('최소 인원은 정원보다 클 수 없어요');
  }
  return problems;
}

/** 초안을 고치는 함수(복사본을 받아 바꾼다) */
type Edit = (mutate: (draft: Draft) => void) => void;

const tracksOf = (d: Draft) => d.groups.flatMap((g) => g.tracks);
const findTrack = (d: Draft, key: string): DraftTrack | undefined =>
  tracksOf(d).find((t) => t.key === key);
/** 일정 key가 든 목록(기본 일정이거나 그 일정을 가진 항목의 일정) */
const listOf = (d: Draft, key: string): DraftSchedule[] | undefined =>
  d.schedules.some((s) => s.key === key)
    ? d.schedules
    : tracksOf(d).find((t) => t.schedules.some((s) => s.key === key))
        ?.schedules;

/**
 * 활동 만들기 · 고치기 폼의 상태와 저장. editing을 주면 고치기(전체 바꾸기), 아니면 programId 프로그램에 만들기.
 * 저장하면 응답으로 초안을 다시 만든다: 새로 만든 일정 · 묶음 · 항목이 id를 받아야 다음 고치기에서 그 행이 남는다.
 * 더하기 · 빼기는 다음에 초점을 둘 줄의 key를 돌려준다(초점 옮기기는 화면이 한다)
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

  const save = useMutation({
    // 고치기는 경로가 아니라 고치는 활동의 프로그램으로 보낸다(다른 경로로 들어와도 프로그램이 바뀌지 않게)
    mutationFn: () => {
      const input = toInput(draft, editing?.programId ?? programId);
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
          const index = tracksOf(draft).findIndex((t) => t.key === view.key);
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
      add: (phase: SchedulePhase) => {
        const schedule = newSchedule(phase);
        edit((d) => {
          const track = viewTrack && findTrack(d, viewTrack.key);
          if (track) track.schedules.push({ ...schedule, replaces: null });
          else d.schedules.push(schedule);
        });
        return schedule.key;
      },
      /** 일정 하나 고치기(기본 · 항목 일정 모두 key로 찾는다) */
      update: (key: string, mutate: (schedule: DraftSchedule) => void) =>
        edit((d) => {
          const schedule = listOf(d, key)?.find((s) => s.key === key);
          if (schedule) mutate(schedule);
        }),
      /** 시작 바꾸기. 시작 날짜를 비우면 끝도 비운다(서버는 시작 없는 끝을 받지 않는다) */
      setFrom: (key: string, from: DraftDateTime) =>
        edit((d) => {
          const schedule = listOf(d, key)?.find((s) => s.key === key);
          if (!schedule) return;
          schedule.from = from;
          if (from.date === '') schedule.to = { date: '', time: '' };
        }),
      move: (key: string, dir: -1 | 1) =>
        edit((d) => {
          const list = listOf(d, key);
          if (list)
            move(
              list,
              list.findIndex((s) => s.key === key),
              dir,
            );
        }),
      /** 이 기본 일정을 대신하는 항목 일정 수(빼기 전에 알린다) */
      replacedBy: (key: string) =>
        tracksOf(draft)
          .flatMap((t) => t.schedules)
          .filter((s) => s.replaces === key).length,
      /** 일정 빼기. 기본 일정을 빼면 그것을 대신하던 항목 일정은 더하는 일정이 된다(그 항목의 일정 끝으로 간다) */
      remove: (key: string) => {
        const list = listOf(draft, key) ?? [];
        const next = neighborKey(
          list,
          list.findIndex((s) => s.key === key),
        );
        edit((d) => {
          const target = listOf(d, key);
          target?.splice(
            target.findIndex((s) => s.key === key),
            1,
          );
          for (const schedule of tracksOf(d).flatMap((t) => t.schedules))
            if (schedule.replaces === key) schedule.replaces = null;
        });
        return next;
      },
      /** 선발 과정 일정에 상태 선택지 더하기(10개까지) */
      addOption: (key: string) => {
        const schedule = listOf(draft, key)?.find((s) => s.key === key);
        if (!schedule || schedule.options.length >= OPTION_MAX) return null;
        const option = newOption(schedule.options);
        edit((d) => {
          listOf(d, key)
            ?.find((s) => s.key === key)
            ?.options.push(option);
        });
        return option.key;
      },
    },
    groups: {
      add: () => {
        const group = newGroup();
        edit((d) => void d.groups.push(group));
        return group.key;
      },
      addTrack: (groupKey: string) => {
        const track = newTrack();
        edit(
          (d) =>
            void d.groups.find((g) => g.key === groupKey)?.tracks.push(track),
        );
        return track.key;
      },
      /** 항목의 덮어쓰기 칸 켜고 끄기. 켤 때 비어 있으면 기본값을 채워 둔다(고칠 곳만 바꾸게) */
      toggleOverride: (trackKey: string, field: OverrideField, on: boolean) =>
        edit((d) => {
          const o = findTrack(d, trackKey)?.overrides;
          if (!o) return;
          o.on[field] = on;
          if (!on) return;
          if (field === 'place') {
            if (Object.values(o.place).every((v) => v === ''))
              o.place = { ...d.place };
          } else if (field === 'period') {
            if (!o.period.from.date && !o.period.to.date)
              o.period = structuredClone(d.period);
          } else if (o[field] === '') o[field] = d[field];
        }),
    },
  };
}

export type ActivityForm = ReturnType<typeof useActivityForm>;

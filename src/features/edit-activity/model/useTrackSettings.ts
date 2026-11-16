import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ApiError } from '@/shared/api';
import { toast } from '@dearby/design-system';
import {
  useRefreshActivities,
  useUpdateTrackSettings,
  type Activity,
  type TrackGroupMode,
  type TrackSettingsInput,
} from '@/entities/activity';

// 트랙 설정(서버 활동 API "트랙 설정", #272): 구분마다 다른 트랙의 일정 가리기, "지원할 때 고름" 항목마다 정원.
// 활동 본문(PUT)과 따로 된 주소로 통째로 저장한다. 활동 고치기는 이 칸을 읽지 않고 같은 id의 설정을 그대로 둔다.
// 그래서 이 상태는 활동 초안과 따로 들고, 서버에 저장된 묶음 · 항목(id)과 저장된 방식으로만 판정한다

const CAPACITY_MAX = 10000;
const INT = /^\d+$/;

/** 가리기를 둘 수 있는 방식: 참가자가 트랙에 속하는 구분(골라 담기에는 없다, 서버 400) */
export const canHide = (mode: TrackGroupMode) => mode !== 'PICK';
/** 정원을 둘 수 있는 방식: 지원할 때 고름만(그 밖은 서버 400) */
export const canLimit = (mode: TrackGroupMode) => mode === 'APPLY';

const capacityText = (capacity: number | null | undefined) =>
  capacity == null ? '' : String(capacity);

/** 정원 칸의 문제. 비면 정원 없음 */
export function capacityProblem(value: string) {
  const text = value.trim();
  if (text === '') return null;
  if (!INT.test(text)) return '숫자로 넣어 주세요';
  const n = Number(text);
  if (n < 1 || n > CAPACITY_MAX)
    return `1에서 ${CAPACITY_MAX} 사이로 넣어 주세요`;
  return null;
}

/**
 * 트랙 설정의 상태와 저장. activity는 서버에 저장된 지금 활동(활동을 저장하면 다시 받은 것)이다.
 * 고친 값만 따로 들고 나머지는 받은 값을 보인다: 활동을 저장해 응답이 바뀌어도 아직 저장하지 않은 설정은 남는다
 */
export function useTrackSettings(activity: Activity | undefined) {
  const [hideEdits, setHideEdits] = useState<Record<string, boolean>>({});
  const [capacityEdits, setCapacityEdits] = useState<Record<string, string>>(
    {},
  );
  const update = useUpdateTrackSettings(activity?.id ?? '');
  const refreshActivities = useRefreshActivities();

  const groups = (activity?.trackGroups ?? []).flatMap((group) =>
    group.id ? [{ ...group, id: group.id, mode: group.mode ?? 'APPLY' }] : [],
  );
  const savedGroup = (id: string | undefined) =>
    id ? groups.find((g) => g.id === id) : undefined;
  const savedTrack = (id: string | undefined) =>
    id ? groups.flatMap((g) => g.tracks).find((t) => t.id === id) : undefined;

  const hideOf = (groupId: string) =>
    hideEdits[groupId] ?? savedGroup(groupId)?.hideOtherTracks ?? false;
  const capacityOf = (trackId: string) =>
    capacityEdits[trackId] ?? capacityText(savedTrack(trackId)?.capacity);

  // 저장된 방식에서 쓸 수 있는 칸만 본문 · 고친 내용 · 문제로 센다(방식을 바꿨으면 활동을 먼저 저장한다)
  const body: TrackSettingsInput = {
    trackGroups: groups.map((group) => ({
      id: group.id,
      hideOtherTracks: canHide(group.mode) && hideOf(group.id),
      ...(canLimit(group.mode) && {
        tracks: group.tracks.flatMap((track) => {
          if (!track.id) return [];
          const text = capacityOf(track.id).trim();
          return [
            { id: track.id, capacity: text === '' ? null : Number(text) },
          ];
        }),
      }),
    })),
  };
  const saved: TrackSettingsInput = {
    trackGroups: groups.map((group) => ({
      id: group.id,
      hideOtherTracks: canHide(group.mode) && (group.hideOtherTracks ?? false),
      ...(canLimit(group.mode) && {
        tracks: group.tracks.flatMap((track) =>
          track.id ? [{ id: track.id, capacity: track.capacity ?? null }] : [],
        ),
      }),
    })),
  };
  const capacityProblems = groups
    .filter((g) => canLimit(g.mode))
    .flatMap((g) => g.tracks)
    .some((t) => t.id && capacityProblem(capacityOf(t.id)));
  const dirty = JSON.stringify(body) !== JSON.stringify(saved);

  const save = useMutation({
    mutationFn: () => update(body),
    onSuccess: async () => {
      setHideEdits({});
      setCapacityEdits({});
      toast('트랙 설정을 저장했어요');
      await refreshActivities();
    },
    // 400(없는 묶음 · 항목, 방식이 바뀜) · 404면 그사이 활동이 바뀌었을 수 있어 다시 받는다
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.status === 400 || error.status === 404)
      )
        void refreshActivities();
    },
  });

  return {
    /** 저장된 묶음(id로). 없으면 아직 저장하지 않은 묶음 */
    savedGroup,
    savedTrack,
    hideOf,
    capacityOf,
    setHide: (groupId: string, on: boolean) =>
      setHideEdits((prev) => ({ ...prev, [groupId]: on })),
    setCapacity: (trackId: string, value: string) =>
      setCapacityEdits((prev) => ({ ...prev, [trackId]: value })),
    /** 저장할 묶음이 있는지(저장된 묶음이 하나도 없으면 설정할 것이 없다) */
    any: groups.some((g) => canHide(g.mode)),
    dirty,
    problem: capacityProblems
      ? '트랙 정원은 1에서 10000 사이 숫자로 넣거나 비워 주세요'
      : null,
    save,
    submit: () => {
      if (!capacityProblems && dirty && !save.isPending) save.mutate();
    },
  };
}

export type TrackSettings = ReturnType<typeof useTrackSettings>;

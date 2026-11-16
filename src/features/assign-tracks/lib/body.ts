import type { Activity } from '@/entities/activity';

/** 호스트가 배정하는 구분(ASSIGN). #248 전 서버는 mode가 없어 배정 구분이 없다 */
export const assignGroups = (activity: Activity) =>
  activity.trackGroups.filter((group) => group.id && group.mode === 'ASSIGN');

/** 배정 구분마다 지금 배정된 항목(없으면 '') */
export function currentPicks(activity: Activity, trackIds: string[]) {
  const ids = new Set(trackIds);
  return Object.fromEntries(
    assignGroups(activity).map((group) => [
      group.id!,
      group.tracks.find((track) => track.id && ids.has(track.id))?.id ?? '',
    ]),
  );
}

/**
 * 저장 본문의 trackIds. 서버 PUT …/tracks는 통째로 바꾸기라(보내지 않은 구분은 비운다) 받은 trackIds에서
 * 배정 구분의 항목만 고른 것으로 바꾸고, 나머지(지원할 때 고른 항목)는 받은 그대로 되돌려 보낸다
 */
export function assignedTrackIds(
  activity: Activity,
  trackIds: string[],
  picks: Record<string, string>,
) {
  const assign = assignGroups(activity);
  const assignIds = new Set(
    assign.flatMap((group) =>
      group.tracks.flatMap((t) => (t.id ? [t.id] : [])),
    ),
  );
  const kept = trackIds.filter((id) => !assignIds.has(id));
  const picked = assign.flatMap((group) => {
    const id = picks[group.id!];
    return id ? [id] : [];
  });
  return [...kept, ...picked];
}

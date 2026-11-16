import type { Activity, TrackGroup, TrackGroupMode } from '../model/types';

export type TrackInfo = {
  id: string;
  name: string;
  group: TrackGroup;
  /** #248 전 서버는 mode가 없다(그때의 뜻은 APPLY) */
  mode: TrackGroupMode;
};

/** 저장된 항목 id → 항목 이름 · 딸린 구분 · 방식 */
export function trackInfo(activity: Activity): Map<string, TrackInfo> {
  return new Map(
    activity.trackGroups.flatMap((group) =>
      group.tracks.flatMap((track) =>
        track.id
          ? [
              [
                track.id,
                {
                  id: track.id,
                  name: track.name,
                  group,
                  mode: group.mode ?? 'APPLY',
                },
              ] as const,
            ]
          : [],
      ),
    ),
  );
}

/** 항목 id들을 "서울 · AI"로. 활동에 없는 id는 건너뛴다 */
export const trackNames = (info: Map<string, TrackInfo>, trackIds: string[]) =>
  trackIds.flatMap((id) => {
    const track = info.get(id);
    return track ? [track.name] : [];
  });

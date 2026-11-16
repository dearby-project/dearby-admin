import type { Activity } from '@/entities/activity';
import type { Participant, TrackSeats } from '@/entities/participant';

// 서버 Selection.kt "decisionStages"와 같은 규칙을 화면이 센다: 발표 전에 몇 명이 다음 단계로 · 확정 · 탈락되는지 미리 보이려고.
// 한꺼번에 발표의 수는 서버 미리 보기(#259)를 먼저 쓰고, 이 계산은 그 주소가 없거나 실패할 때와
// 바로 알림(고른 사람만 세는 미리 보기가 서버에 없다)에 쓴다. 마지막 단계인지는 서버가 준 selection.lastStage를 먼저 믿는다.
// 어긋나도 서버가 실제로 정하고 결과 수를 돌려준다

/** 항목 id → 딸린 구분 id */
export const groupOfTrack = (activity: Activity) =>
  new Map(
    activity.trackGroups.flatMap((group) =>
      group.tracks.flatMap((track) =>
        track.id && group.id ? [[track.id, group.id] as const] : [],
      ),
    ),
  );

/**
 * 대상(trackIds)에 고른 항목(chosen)의 사람이 드는지(계약 "그룹에 붙은 트랙을 읽는 법"):
 * 다른 구분은 그리고, 같은 구분은 또는, 비면 모두. 이 활동에 없는 항목은 무시한다
 */
export function targetMatches(
  target: string[],
  chosen: Set<string>,
  groupOf: Map<string, string>,
) {
  const byGroup = new Map<string, string[]>();
  for (const id of target) {
    const group = groupOf.get(id);
    if (group) byGroup.set(group, [...(byGroup.get(group) ?? []), id]);
  }
  return [...byGroup.values()].every((ids) => ids.some((id) => chosen.has(id)));
}

/**
 * 그 사람(trackIds)이 거칠 선발 단계의 id(순서대로). 단계를 적지 않은 활동은 [null](단계 하나).
 * 그 사람에게 맞는 일정(기본 일정 + 고른 항목의 일정 + 맞는 일정그룹)에 없고 다른 일정에는 있는 단계는 건너뛴다
 */
export function decisionStages(
  activity: Activity,
  trackIds: string[],
): (string | null)[] {
  const stages = activity.selectionStages ?? [];
  if (stages.length === 0) return [null];
  const ids = new Set(trackIds);
  // 묶음마다 처음 고른 항목만(서버 resolve와 같다)
  const chosen = activity.trackGroups.flatMap((group) => {
    const track = group.tracks.find((t) => t.id && ids.has(t.id));
    return track ? [track] : [];
  });
  const chosenIds = new Set(chosen.flatMap((t) => (t.id ? [t.id] : [])));
  const groupOf = groupOfTrack(activity);
  const mine = [
    ...activity.schedules,
    ...chosen.flatMap((track) => track.overrides.schedules),
    ...(activity.scheduleGroups ?? [])
      .filter((group) => targetMatches(group.trackIds, chosenIds, groupOf))
      .flatMap((group) => group.schedules),
  ];
  const all = [
    ...activity.schedules,
    ...activity.trackGroups.flatMap((group) =>
      group.tracks.flatMap((track) => track.overrides.schedules),
    ),
    ...(activity.scheduleGroups ?? []).flatMap((group) => group.schedules),
  ];
  const dated = new Set(all.flatMap((s) => (s.stage?.id ? [s.stage.id] : [])));
  const own = new Set(mine.flatMap((s) => (s.stage?.id ? [s.stage.id] : [])));
  const result = stages.flatMap((stage) =>
    stage.id && (own.has(stage.id) || !dated.has(stage.id)) ? [stage.id] : [],
  );
  return result.length > 0 ? result : [null];
}

export type AnnouncementPreview = {
  advanced: number;
  confirmed: number;
  rejected: number;
  /** 그 단계에 있지만 표시하지 않아 남는 사람 */
  staying: number;
  /** 지금 확정된 사람(정원 견주기) */
  approved: number;
  /** 서버 미리 보기에서 받은 정원 판정과 정원. 화면이 센 값에는 없다 */
  overCapacity?: boolean;
  capacity?: number | null;
  /** 정원을 둔 트랙마다 발표 뒤 확정된 수(서버 미리 보기의 tracks, 없으면 화면이 센 값) */
  tracks: TrackSeats[];
};

/** 정원을 둔 트랙(지원할 때 고름 구분의 항목만, 묶음 · 항목 순서). 서버 trackSeats와 같다 */
export const limitedTracks = (activity: Activity) =>
  activity.trackGroups
    .filter((group) => (group.mode ?? 'APPLY') === 'APPLY')
    .flatMap((group) =>
      group.tracks.flatMap((track) =>
        track.id && track.capacity != null
          ? [{ id: track.id, name: track.name, capacity: track.capacity }]
          : [],
      ),
    );

/** 트랙마다 지금 확정된 수(목록에는 탈퇴한 사람이 없어 서버가 세는 수와 같다) */
export function approvedByTrack(participants: Participant[]) {
  const counts = new Map<string, number>();
  for (const p of participants)
    if (p.approvalStatus === 'APPROVED')
      for (const id of p.trackIds ?? [])
        counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

/** 그 단계(stageId)에 있는 대기 중인 지원자인지 */
export const atStage = (participant: Participant, stageId: string | null) =>
  participant.approvalStatus === 'PENDING' &&
  participant.selection?.currentStage != null &&
  participant.selection.currentStage.id === stageId;

/**
 * 발표하면 바뀔 사람 수. people을 주면 그 사람들만(바로 알림의 표시 = 발표), 아니면 그 단계 · 대상의 표시한 지원자 모두.
 * outcome을 주면 표시 대신 그 값으로 센다(바로 알림에서 지금 누른 표시)
 */
export function previewAnnouncement({
  activity,
  participants,
  stageId,
  trackIds,
  people,
  outcome,
}: {
  activity: Activity;
  participants: Participant[];
  stageId: string | null;
  trackIds: string[];
  people?: Set<string>;
  outcome?: 'PASSED' | 'FAILED';
}): AnnouncementPreview {
  const groupOf = groupOfTrack(activity);
  const preview: AnnouncementPreview = {
    advanced: 0,
    confirmed: 0,
    rejected: 0,
    staying: 0,
    approved: participants.filter((p) => p.approvalStatus === 'APPROVED')
      .length,
    tracks: [],
  };
  const confirming = new Map<string, number>();
  for (const participant of participants) {
    if (!atStage(participant, stageId)) continue;
    if (people && !people.has(participant.userId)) continue;
    const mine = participant.trackIds ?? [];
    if (!targetMatches(trackIds, new Set(mine), groupOf)) continue;
    const mark = outcome ?? participant.selection?.mark ?? null;
    if (mark === null) preview.staying += 1;
    else if (mark === 'FAILED') preview.rejected += 1;
    else if (
      participant.selection?.lastStage ??
      decisionStages(activity, mine).at(-1) === stageId
    ) {
      preview.confirmed += 1;
      for (const id of mine) confirming.set(id, (confirming.get(id) ?? 0) + 1);
    } else preview.advanced += 1;
  }
  const approved = approvedByTrack(participants);
  preview.tracks = limitedTracks(activity).map((track) => {
    const coming = confirming.get(track.id) ?? 0;
    const approvedAfter = (approved.get(track.id) ?? 0) + coming;
    return {
      trackId: track.id,
      capacity: track.capacity,
      approvedAfter,
      over: coming > 0 && approvedAfter > track.capacity,
    };
  });
  return preview;
}

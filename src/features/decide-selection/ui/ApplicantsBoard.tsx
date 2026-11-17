'use client';

import { useId, useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Checkbox,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Icon,
  Text,
  toast,
  ToggleGroup,
  ToggleGroupItem,
} from '@dearby/design-system';
import { trackInfo, trackNames, type Activity } from '@/entities/activity';
import {
  announceSelection,
  APPROVAL_STATUS_LABELS,
  groupTeamId,
  markSelection,
  OUTCOME_LABELS,
  participationErrorMessage,
  useAnnouncementPreview,
  useRefreshParticipants,
  type Participant,
  type SelectionSettings,
  type StageOutcome,
  type StageRef,
  type TrackCount,
} from '@/entities/participant';
import {
  sizeRangeText,
  sizeWarningText,
  TEAM_ORIGIN_LABELS,
  type Team,
} from '@/entities/team';
import { ApiError } from '@/shared/api';
import { formatDateTime } from '@/shared/lib';
import {
  ConfirmDialog,
  DataCell,
  DataRow,
  DataTable,
  OptionSelect,
  Section,
} from '@/shared/ui';
import {
  atStage,
  confirmedByTrack,
  previewAnnouncement,
  type AnnouncementPreview,
} from '../lib/stages';
import { CompleteAllButton, CompletionCell } from './Completion';
import { ResultNoticeField } from './ResultNoticeField';
import { TeamDecision } from './TeamDecision';

const ALL = 'all';

/**
 * 표의 한 덩이: 개인 신청 한 줄, 또는 팀 한 줄(펼치면 팀원). 확정된 참가자는 지금 든 팀(currentTeamId),
 * 선발 중 · 거절된 신청은 팀으로 지원한 묶음(teamId)으로 묶는다(groupTeamId)
 */
type Entry =
  | { kind: 'person'; participant: Participant }
  | { kind: 'team'; teamId: string; members: Participant[] };

type Pending =
  { kind: 'mark'; outcome: StageOutcome | null } | { kind: 'announce' };

const STATUS_VARIANT = {
  PENDING: 'outline',
  APPROVED: 'mint',
  REJECTED: 'muted',
} as const;

/** 단계 이름. 단계를 적지 않은 활동의 단계는 이름이 없어 "선발" */
const stageName = (stage: StageRef | null | undefined) =>
  stage ? (stage.name ?? '선발') : null;

/** "다음 단계로 2명 · 확정 1명 · 탈락 3명" */
function previewText(preview: AnnouncementPreview) {
  return [
    `다음 단계로 ${preview.advanced}명`,
    `확정 ${preview.confirmed}명`,
    `탈락 ${preview.rejected}명`,
  ].join(' · ');
}

/**
 * 신청자 목록과 선발 결과(서버 "선발 결과 발표", 계약 "결과를 알리는 방식" · "선발 단계"):
 * 결과를 알리는 방식, 단계 보기, 단계에 있는 지원자 여럿에게 통과 · 탈락 표시, 한꺼번에 발표(트랙별로도).
 * 발표 전에 바뀔 사람 수는 서버 미리 보기로 받아(없으면 화면이 lib/stages로 세어) 확인 대화상자에 보인다
 */
export function ApplicantsBoard({
  activity,
  participants,
  trackCounts,
  teams,
  settings,
  detailHref,
}: {
  activity: Activity;
  participants: Participant[];
  /** 트랙마다 지금 확정된 수와 정원(신청자 목록의 trackCounts) */
  trackCounts: TrackCount[];
  /** 활동의 팀(팀 이름 · 팀장 · 인원). 받기 전이거나 실패면 undefined */
  teams: Team[] | undefined;
  settings: SelectionSettings;
  detailHref: (userId: string) => string;
}) {
  const stages = settings.stages;
  const staged = stages.length > 0;
  const batch = settings.resultNotice === 'BATCH';
  const [view, setView] = useState<string>(ALL);
  // 표시 · 발표할 단계: 단계를 적지 않은 활동은 늘 null(단계 하나), 적은 활동은 고른 단계(전체 보기면 없음)
  const stageId: string | null | undefined = staged
    ? view === ALL
      ? undefined
      : view
    : null;
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<Pending | null>(null);
  const [target, setTarget] = useState<Record<string, string>>({});
  const tracks = useMemo(() => trackInfo(activity), [activity]);
  const refresh = useRefreshParticipants(activity.id);
  const selectId = useId();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const confirmed = useMemo(() => confirmedByTrack(trackCounts), [trackCounts]);
  const teamById = useMemo(
    () => new Map((teams ?? []).map((team) => [team.id, team])),
    [teams],
  );

  const rows =
    staged && view !== ALL
      ? participants.filter((p) => atStage(p, view))
      : participants;
  const selectable = (p: Participant) =>
    stageId !== undefined && atStage(p, stageId);
  const selectableRows = rows.filter(selectable);
  // 보기가 바뀌거나 목록이 다시 와 고를 수 없게 된 사람은 빼고 센다
  const chosen = selectableRows.filter((p) => selected.has(p.userId));
  const allChosen =
    selectableRows.length > 0 && chosen.length === selectableRows.length;

  const changeView = (next: string) => {
    setView(next);
    setSelected(new Set());
  };
  const toggle = (userId: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(userId);
      else next.delete(userId);
      return next;
    });

  // 발표 대상 트랙: 골라 담기가 아닌 구분마다 하나(비우면 모두)
  const targetGroups = activity.trackGroups.filter(
    (group) =>
      group.id && (group.mode ?? 'APPLY') !== 'PICK' && group.tracks.length > 0,
  );
  const targetIds = Object.values(target).filter(Boolean);

  const onError = (error: unknown) => {
    if (
      error instanceof ApiError &&
      (error.code === 'NOT_AT_STAGE' ||
        error.status === 400 ||
        error.status === 404)
    )
      void refresh();
  };
  const mark = useMutation({
    mutationFn: (outcome: StageOutcome | null) =>
      markSelection(
        activity.id,
        stageId ?? null,
        chosen.map((p) => ({ userId: p.userId, outcome })),
      ),
    onSuccess: async (_, outcome) => {
      const n = chosen.length;
      await refresh();
      setSelected(new Set());
      setPending(null);
      toast(
        !batch
          ? `${n}명의 결과를 발표했어요`
          : outcome === null
            ? `${n}명의 표시를 지웠어요`
            : `${n}명을 ${outcome === 'PASSED' ? '통과로' : '탈락으로'} 표시했어요`,
      );
    },
    onError,
  });
  const announce = useMutation({
    mutationFn: () =>
      announceSelection(activity.id, stageId ?? null, targetIds),
    onSuccess: async (summary) => {
      await refresh();
      setPending(null);
      toast(
        `발표했어요: ${previewText({ ...summary, staying: 0, approved: 0, tracks: [] })}`,
      );
    },
    onError,
  });

  // 한꺼번에 발표의 수: 서버 미리 보기(발표와 같은 함수)를 쓰고, 받기 전 · 옛 서버(404) · 실패면 화면이 센 값.
  // 남는 사람(표시 없음)은 서버가 세지 않아 늘 화면이 센다
  const serverPreview = useAnnouncementPreview(
    activity.id,
    stageId ?? null,
    targetIds,
    batch && stageId !== undefined,
  );
  const localPreview =
    stageId !== undefined
      ? previewAnnouncement({
          activity,
          participants,
          stageId,
          trackIds: targetIds,
          confirmed,
        })
      : null;
  const fromServer = batch ? serverPreview.data : undefined;
  const announcePreview: AnnouncementPreview | null =
    localPreview && fromServer
      ? {
          advanced: fromServer.advanced,
          confirmed: fromServer.confirmed,
          rejected: fromServer.rejected,
          staying: localPreview.staying,
          approved: fromServer.approvedAfter - fromServer.confirmed,
          overCapacity: fromServer.overCapacity,
          capacity: fromServer.capacity,
          // #272 전 서버는 트랙마다의 수를 싣지 않아 화면이 센 값을 쓴다
          tracks: fromServer.tracks ?? localPreview.tracks,
        }
      : localPreview;
  const marked = announcePreview
    ? announcePreview.advanced +
      announcePreview.confirmed +
      announcePreview.rejected
    : 0;
  const capacityProblem = (preview: AnnouncementPreview) => {
    // 서버 미리 보기가 있으면 그 판정(overCapacity)과 정원을 쓴다
    const capacity =
      preview.capacity !== undefined ? preview.capacity : activity.capacity;
    const over =
      preview.overCapacity ??
      (capacity !== null &&
        preview.confirmed > 0 &&
        preview.approved + preview.confirmed > capacity);
    return over && capacity !== null
      ? `확정되면 정원 ${capacity}명을 넘어요(지금 확정 ${preview.approved}명). 이대로는 발표되지 않아요`
      : null;
  };
  // 트랙별 정원(서버 #272): 이번에 그 트랙으로 확정되는 사람이 있고 발표 뒤 수가 정원을 넘는 트랙
  const trackCapacityProblem = (preview: AnnouncementPreview) => {
    const over = preview.tracks.filter((seat) => seat.over);
    if (over.length === 0) return null;
    const names = over.map(
      (seat) =>
        `${tracks.get(seat.trackId)?.name ?? '트랙'} ${seat.approvedAfter}/${seat.capacity}명`,
    );
    return `확정되면 트랙 정원을 넘어요: ${names.join(' · ')}. 이대로는 발표되지 않아요`;
  };
  const capacityWarning = (preview: AnnouncementPreview) =>
    [capacityProblem(preview), trackCapacityProblem(preview)]
      .filter(Boolean)
      .join('\n') || null;
  const trackName = (id: string) => tracks.get(id)?.name;

  // 확인 대화상자의 글
  const dialog = (() => {
    if (!pending || stageId === undefined) return null;
    const where = staged
      ? `${stageName(stages.find((s) => s.id === stageId) ?? null)} 단계`
      : '선발';
    if (pending.kind === 'announce' && announcePreview) {
      const targetText =
        targetIds.length > 0
          ? `대상: ${trackNames(tracks, targetIds).join(' · ')}\n`
          : '';
      return {
        title: `${where} 결과 발표`,
        message: [
          `${targetText}${previewText(announcePreview)}`,
          announcePreview.staying > 0
            ? `표시하지 않은 ${announcePreview.staying}명은 이 단계에 남아요`
            : null,
          '지원자에게 알림이 가고, 발표한 결과는 바꿀 수 없어요',
        ]
          .filter(Boolean)
          .join('\n'),
        warning: capacityWarning(announcePreview),
        action: '발표하기',
      };
    }
    if (pending.kind === 'mark' && pending.outcome) {
      // 바로 알림: 표시가 곧 발표다
      const preview = previewAnnouncement({
        activity,
        participants,
        stageId,
        trackIds: [],
        people: new Set(chosen.map((p) => p.userId)),
        outcome: pending.outcome,
        confirmed,
      });
      return {
        title: `${chosen.length}명 ${OUTCOME_LABELS[pending.outcome]}`,
        message: [
          `바로 알림이라 표시하면 곧 발표돼요\n${previewText(preview)}`,
          '지원자에게 알림이 가고, 발표한 결과는 바꿀 수 없어요',
        ].join('\n'),
        warning: capacityWarning(preview),
        action: `${OUTCOME_LABELS[pending.outcome]} 발표`,
      };
    }
    return null;
  })();
  const confirming = pending?.kind === 'announce' ? announce : mark;

  const markBy = (outcome: StageOutcome | null) => {
    if (chosen.length === 0) return;
    if (batch) mark.mutate(outcome);
    else {
      mark.reset();
      setPending({ kind: 'mark', outcome });
    }
  };

  // 트랙별 확정 수 / 정원(서버 trackCounts): 정원을 둔 트랙이 하나라도 있는 "지원할 때 고름" 구분만 보인다
  const countOf = new Map(trackCounts.map((t) => [t.trackId, t]));
  const seatGroups = activity.trackGroups.flatMap((group) => {
    if (!group.id || (group.mode ?? 'APPLY') !== 'APPLY') return [];
    const seats = group.tracks.flatMap((track) => {
      const count = track.id ? countOf.get(track.id) : undefined;
      if (!count) return [];
      return [
        {
          id: count.trackId,
          name: count.name,
          approved: count.confirmedCount,
          capacity: count.capacity,
          full:
            count.capacity !== null && count.confirmedCount >= count.capacity,
        },
      ];
    });
    return seats.some((seat) => seat.capacity !== null)
      ? [{ id: group.id, name: group.name, seats }]
      : [];
  });

  // 팀 한 덩이로 묶는다(신청 순으로 그 팀의 첫 사람 자리). 확정된 참가자는 지금 든 팀, 선발 중이면 지원한 팀
  const entries: Entry[] = [];
  const teamEntries = new Map<string, Entry & { kind: 'team' }>();
  for (const participant of rows) {
    const teamId = groupTeamId(participant);
    if (!teamId) {
      entries.push({ kind: 'person', participant });
      continue;
    }
    let entry = teamEntries.get(teamId);
    if (!entry) {
      entry = { kind: 'team', teamId, members: [] };
      teamEntries.set(teamId, entry);
      entries.push(entry);
    }
    entry.members.push(participant);
  }
  const teamName = (teamId: string) => teamById.get(teamId)?.name ?? '팀';
  const toggleTeam = (teamId: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(teamId)) next.delete(teamId);
      else next.add(teamId);
      return next;
    });
  const setMany = (userIds: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of userIds) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const counts = {
    PENDING: participants.filter((p) => p.approvalStatus === 'PENDING').length,
    APPROVED: participants.filter((p) => p.approvalStatus === 'APPROVED')
      .length,
    REJECTED: participants.filter((p) => p.approvalStatus === 'REJECTED')
      .length,
  };

  const personRow = (participant: Participant, inTeam: boolean) => {
    const name = participant.name ?? participant.handle ?? '프로필 없음';
    const selection = participant.selection;
    // 팀원은 팀 줄에서 함께 고른다(표시는 팀의 대기 중인 팀원 모두에게 붙는다)
    const canSelect = !inTeam && selectable(participant);
    const groupId = inTeam ? groupTeamId(participant) : null;
    const leader =
      groupId !== null &&
      teamById.get(groupId)?.leaderId === participant.userId;
    return (
      <DataRow key={participant.userId}>
        <DataCell>
          {canSelect ? (
            <Checkbox
              aria-label={`${name} 고르기`}
              checked={selected.has(participant.userId)}
              onCheckedChange={(on) => toggle(participant.userId, on === true)}
            />
          ) : (
            <span className="sr-only">
              {inTeam && selectable(participant)
                ? '팀 줄에서 고름'
                : '고를 수 없음'}
            </span>
          )}
        </DataCell>
        <DataCell header className={inTeam ? 'pl-10' : undefined}>
          <Link
            href={detailHref(participant.userId)}
            className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex min-w-0 flex-col">
              <span className="flex flex-wrap items-center gap-2 break-words">
                {groupId !== null && (
                  <span className="sr-only">{`${teamName(groupId)} 팀원 `}</span>
                )}
                {name}
                {leader && <Badge variant="mint">팀장</Badge>}
              </span>
              {participant.handle && (
                <Text variant="caption" tone="muted">
                  {`@${participant.handle}`}
                </Text>
              )}
            </span>
            <Icon
              name="chevronRight"
              size={16}
              className="ml-auto shrink-0 text-muted-foreground"
            />
          </Link>
        </DataCell>
        <DataCell className="whitespace-nowrap">
          <Badge variant={STATUS_VARIANT[participant.approvalStatus]}>
            {APPROVAL_STATUS_LABELS[participant.approvalStatus]}
          </Badge>
          {/* 지난 활동 추가: 회원이 참여했다고 적어 호스트가 확인한 참가자 */}
          {participant.confirmationRequest && (
            <Badge variant="outline" className="ml-1">
              참여 확인됨
            </Badge>
          )}
        </DataCell>
        <DataCell className="whitespace-nowrap">
          {stageName(selection?.currentStage) ?? (
            <Text variant="body" tone="muted">
              없음
            </Text>
          )}
        </DataCell>
        <DataCell className="whitespace-nowrap">
          {selection?.mark ? (
            <Badge
              variant={selection.mark === 'PASSED' ? 'mint' : 'destructive'}
            >
              {`${OUTCOME_LABELS[selection.mark]} 표시`}
            </Badge>
          ) : (
            <Text variant="body" tone="muted">
              없음
            </Text>
          )}
        </DataCell>
        <DataCell className="whitespace-nowrap">
          {stageName(selection?.failedStage) ??
            (participant.approvalStatus === 'REJECTED' ? (
              <Text variant="body" tone="muted">
                바로 거절
              </Text>
            ) : (
              <Text variant="body" tone="muted">
                없음
              </Text>
            ))}
        </DataCell>
        <DataCell>
          {trackNames(tracks, participant.trackIds ?? []).join(' · ') || (
            <Text variant="body" tone="muted">
              없음
            </Text>
          )}
        </DataCell>
        <DataCell className="whitespace-nowrap tabular-nums">
          {formatDateTime(participant.appliedAt)}
        </DataCell>
        <DataCell className="whitespace-nowrap">
          {/* 수료가 바뀌면(한꺼번에 수료 등) 앞서 실패한 안내를 지운다 */}
          <CompletionCell
            key={participant.completedAt ?? 'none'}
            activityId={activity.id}
            participant={participant}
            name={name}
          />
        </DataCell>
      </DataRow>
    );
  };

  // 팀 한 줄: 고르기(그 단계의 팀원 모두), 펼치기, 팀 이름 · 꾸린 쪽 · 팀장 · 인원 · 인원 경고, 팀원 상태, 팀 승인 · 거절. 펼치면 팀원 줄.
  // 팀 승인 · 거절은 그 팀으로 지원한 신청(teamId)에만 가서, 지원한 신청이 없는 팀(활동 안 · 호스트 팀)에는 두지 않는다
  const teamRows = (teamId: string, members: Participant[]) => {
    const team = teamById.get(teamId);
    const name = teamName(teamId);
    const open = expanded.has(teamId);
    const pickable = members.filter(selectable);
    const picked = pickable.filter((p) => selected.has(p.userId));
    const all = participants.filter((p) => groupTeamId(p) === teamId);
    const applied = participants.filter((p) => p.teamId === teamId);
    const leader = team?.members.find((m) => m.leader);
    const range = team ? sizeRangeText(team.minMembers, team.maxMembers) : null;
    const warning = team
      ? sizeWarningText(team.sizeWarning, team.minMembers, team.maxMembers)
      : null;
    const statusText = (['PENDING', 'APPROVED', 'REJECTED'] as const)
      .flatMap((status) => {
        const n = all.filter((p) => p.approvalStatus === status).length;
        return n > 0 ? [`${APPROVAL_STATUS_LABELS[status]} ${n}`] : [];
      })
      .join(' · ');
    return [
      <DataRow key={`team-${teamId}`}>
        <DataCell>
          {pickable.length > 0 ? (
            <Checkbox
              aria-label={`${name} 팀 고르기`}
              checked={
                picked.length === pickable.length
                  ? true
                  : picked.length > 0
                    ? 'indeterminate'
                    : false
              }
              onCheckedChange={(on) =>
                setMany(
                  pickable.map((p) => p.userId),
                  on === true,
                )
              }
            />
          ) : (
            <span className="sr-only">고를 수 없음</span>
          )}
        </DataCell>
        <DataCell header colSpan={8}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => toggleTeam(teamId)}
              className="flex items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Icon
                name={open ? 'chevronDown' : 'chevronRight'}
                size={16}
                className="shrink-0 text-muted-foreground"
              />
              <span className="break-words">{name}</span>
              <span className="sr-only">{`팀원 ${open ? '접기' : '펼치기'}`}</span>
            </button>
            <Badge variant="outline">
              {team ? TEAM_ORIGIN_LABELS[team.origin] : '팀'}
            </Badge>
            <Text variant="caption" tone="muted" tabular>
              {[
                team ? `팀장 ${leader ? leader.name : '없음'}` : null,
                `팀원 ${team ? team.members.length : all.length}명${
                  range ? ` (${range})` : ''
                }`,
                statusText,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {warning && <Badge variant="destructive">{warning}</Badge>}
            {applied.length > 0 && (
              <div className="ml-auto">
                <TeamDecision
                  activity={activity}
                  teamId={teamId}
                  teamName={name}
                  members={applied}
                  participants={participants}
                  trackCounts={trackCounts}
                />
              </div>
            )}
          </div>
        </DataCell>
      </DataRow>,
      ...(open ? members.map((p) => personRow(p, true)) : []),
    ];
  };

  return (
    <div className="flex flex-col gap-5">
      <Section title="선발 결과">
        <ResultNoticeField
          activityId={activity.id}
          value={settings.resultNotice}
        />
        {!staged && (
          <Text variant="caption" tone="muted" className="px-1">
            선발 단계를 적지 않은 활동이라 단계가 하나예요. 통과하면 바로
            확정돼요
          </Text>
        )}
      </Section>

      <section
        aria-labelledby={`${selectId}-title`}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          <Text
            as="h2"
            id={`${selectId}-title`}
            variant="control"
            className="flex items-center gap-3"
          >
            신청자
            <Text variant="body" tone="muted" tabular>
              {`${participants.length}명 · 대기 ${counts.PENDING} · 확정 ${counts.APPROVED}${
                activity.capacity !== null ? `/${activity.capacity}` : ''
              } · 거절 ${counts.REJECTED} · 수료 ${
                participants.filter((p) => p.completedAt).length
              }`}
            </Text>
          </Text>
          {counts.APPROVED > 0 && (
            <div className="ml-auto">
              <CompleteAllButton
                activityId={activity.id}
                participants={participants}
              />
            </div>
          )}
        </div>

        {seatGroups.length > 0 && (
          <ul aria-label="트랙별 확정" className="flex flex-col gap-1 px-1">
            {seatGroups.map((group) => (
              <li key={group.id}>
                <Text variant="caption" tone="muted">
                  {`${group.name}: `}
                </Text>
                {group.seats.map((seat, i) => (
                  <Text
                    key={seat.id}
                    variant="caption"
                    tone={seat.full ? 'destructive' : 'muted'}
                    tabular
                  >
                    {`${i > 0 ? ' · ' : ''}${seat.name} 확정 ${seat.approved}${
                      seat.capacity !== null
                        ? `/${seat.capacity}${seat.full ? ' (찼음)' : ''}`
                        : ' (정원 없음)'
                    }`}
                  </Text>
                ))}
              </li>
            ))}
          </ul>
        )}

        {participants.some((p) => groupTeamId(p)) && (
          <Text variant="caption" tone="muted" className="px-1">
            팀은 한 줄로 묶여요. 확정된 참가자는 지금 든 팀(지원한 팀 · 활동
            안에서 꾸린 팀 · 호스트가 나눈 팀)으로, 선발 중인 신청은 팀으로
            지원한 팀으로 묶여요. 팀으로 지원한 신청은 팀원 한 명씩 결정하지
            않고 팀 줄에서 함께 고르고 승인 · 거절해요. 표시 · 발표도 대기 중인
            팀원 모두에게 같이 붙어요
          </Text>
        )}

        {staged && (
          <ToggleGroup
            type="single"
            aria-label="단계 보기"
            value={view}
            onValueChange={(next) => next && changeView(next)}
            count={stages.length + 1}
            index={
              view === ALL ? 0 : stages.findIndex((s) => s.id === view) + 1
            }
            className="w-full max-w-2xl"
          >
            <ToggleGroupItem value={ALL}>전체</ToggleGroupItem>
            {stages.map((stage, index) => (
              <ToggleGroupItem key={stage.id} value={stage.id}>
                {`${index + 1} ${stage.name}`}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}

        {/* 표시 줄: 단계를 고른 뒤에만(단계가 하나면 늘) */}
        {stageId === undefined ? (
          <Text variant="caption" tone="muted" className="px-1">
            단계를 고르면 그 단계에 있는 지원자에게 통과 · 탈락을 표시하고
            발표할 수 있어요
          </Text>
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Text variant="body" className="mr-auto" aria-live="polite">
                {chosen.length > 0
                  ? `${chosen.length}명 고름`
                  : '표시할 지원자를 골라 주세요'}
              </Text>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-disabled={chosen.length === 0 || mark.isPending}
                className="aria-disabled:opacity-50"
                onClick={() => !mark.isPending && markBy('PASSED')}
              >
                {batch ? '통과로 표시' : '통과 발표'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-disabled={chosen.length === 0 || mark.isPending}
                className="text-destructive aria-disabled:opacity-50"
                onClick={() => !mark.isPending && markBy('FAILED')}
              >
                {batch ? '탈락으로 표시' : '탈락 발표'}
              </Button>
              {batch && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-disabled={chosen.length === 0 || mark.isPending}
                  className="aria-disabled:opacity-50"
                  onClick={() => !mark.isPending && markBy(null)}
                >
                  표시 지우기
                </Button>
              )}
            </div>
            {mark.isError && !pending && (
              <Text variant="caption" tone="destructive" role="alert">
                {participationErrorMessage(
                  mark.error,
                  '표시하지 못했어요. 다시 시도해 주세요',
                  trackName,
                )}
              </Text>
            )}
            {batch && announcePreview && (
              <div className="flex flex-col gap-2 border-t border-border pt-3">
                {targetGroups.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Text variant="caption" tone="muted">
                      발표 대상
                    </Text>
                    {targetGroups.map((group) => (
                      <div key={group.id} className="w-44">
                        <OptionSelect
                          label={`발표 대상 ${group.name}`}
                          value={target[group.id!] ?? ''}
                          noneLabel={`${group.name}: 모두`}
                          options={group.tracks.flatMap((track) =>
                            track.id
                              ? [
                                  {
                                    value: track.id,
                                    label: `${group.name}: ${track.name}`,
                                  },
                                ]
                              : [],
                          )}
                          onChange={(value) =>
                            setTarget((prev) => ({
                              ...prev,
                              [group.id!]: value,
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Text variant="caption" tone="muted" className="mr-auto">
                    {marked > 0
                      ? `발표하면: ${previewText(announcePreview)}${
                          announcePreview.staying > 0
                            ? ` · 표시하지 않은 ${announcePreview.staying}명은 남아요`
                            : ''
                        }`
                      : '발표할 표시가 없어요'}
                  </Text>
                  <Button
                    type="button"
                    size="sm"
                    aria-disabled={marked === 0}
                    className="aria-disabled:opacity-50"
                    onClick={() => {
                      if (marked === 0) return;
                      // 그사이 다른 운영자가 표시했을 수 있어 대화상자를 열 때 다시 센다
                      if (fromServer) void serverPreview.refetch();
                      announce.reset();
                      setPending({ kind: 'announce' });
                    }}
                  >
                    발표하기
                  </Button>
                </div>
                {marked > 0 && capacityWarning(announcePreview) && (
                  <Text
                    variant="caption"
                    tone="destructive"
                    className="whitespace-pre-line"
                  >
                    {capacityWarning(announcePreview)}
                  </Text>
                )}
              </div>
            )}
          </div>
        )}

        {rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {participants.length === 0
                  ? '아직 신청한 사람이 없어요'
                  : '이 단계에 있는 지원자가 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable
            caption="신청자"
            columns={[
              { label: '고르기', hidden: true, className: 'w-px' },
              { label: '이름' },
              { label: '상태', className: 'whitespace-nowrap' },
              { label: '지금 단계', className: 'whitespace-nowrap' },
              { label: '표시', className: 'whitespace-nowrap' },
              { label: '탈락 단계', className: 'whitespace-nowrap' },
              { label: '트랙' },
              { label: '신청', className: 'whitespace-nowrap' },
              { label: '수료', className: 'whitespace-nowrap' },
            ]}
          >
            {selectableRows.length > 0 && (
              <DataRow>
                <DataCell>
                  <Checkbox
                    aria-label="이 단계의 지원자 모두 고르기"
                    checked={
                      allChosen
                        ? true
                        : chosen.length > 0
                          ? 'indeterminate'
                          : false
                    }
                    onCheckedChange={(on) =>
                      setSelected(
                        on === true
                          ? new Set(selectableRows.map((p) => p.userId))
                          : new Set(),
                      )
                    }
                  />
                </DataCell>
                <DataCell
                  colSpan={8}
                  className="text-caption text-muted-foreground"
                >
                  {`고를 수 있는 지원자 ${selectableRows.length}명 모두`}
                </DataCell>
              </DataRow>
            )}
            {entries.map((entry) =>
              entry.kind === 'person'
                ? personRow(entry.participant, false)
                : teamRows(entry.teamId, entry.members),
            )}
          </DataTable>
        )}
      </section>

      {dialog && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setPending(null)}
          title={dialog.title}
          message={dialog.message}
          action={dialog.action}
          variant="default"
          onConfirm={() =>
            pending?.kind === 'announce'
              ? announce.mutate()
              : pending?.kind === 'mark' && mark.mutate(pending.outcome)
          }
          pending={confirming.isPending}
          warning={dialog.warning}
          blocked={dialog.warning !== null}
          error={
            confirming.isError
              ? participationErrorMessage(
                  confirming.error,
                  pending?.kind === 'announce'
                    ? '발표하지 못했어요. 다시 시도해 주세요'
                    : '표시하지 못했어요. 다시 시도해 주세요',
                  trackName,
                )
              : null
          }
        />
      )}
    </div>
  );
}

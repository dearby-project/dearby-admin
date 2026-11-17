'use client';

import { Badge, Skeleton, Text } from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import { QUESTION_KIND_LABELS } from '@/entities/application-form';
import {
  APPROVAL_STATUS_LABELS,
  OUTCOME_LABELS,
  participationErrorMessage,
  useParticipant,
  type Answer,
  type ParticipantDetail,
} from '@/entities/participant';
import {
  TEAM_ORIGIN_LABELS,
  useActivityTeams,
  type Team,
} from '@/entities/team';
import { AssignTracks } from '@/features/assign-tracks';
import { formatDateTime } from '@/shared/lib';
import {
  Breadcrumbs,
  DetailList,
  LoadError,
  LoadingRegion,
  PageHeader,
  Section,
} from '@/shared/ui';

const displayName = (p: ParticipantDetail | undefined) =>
  p ? (p.name ?? p.handle ?? '프로필 없음') : '지원자';

/**
 * 팀 줄(서버 팀 API "신청자 목록의 팀"): 지금 든 팀(currentTeamId)과 꾸린 쪽 · 팀장 여부, 팀으로 지원한 팀(teamId)이 지금 팀과 다르면 그것도.
 * 팀 이름은 팀 목록에서 id로 찾고, 받기 전이거나 못 찾으면 "팀"이다. currentTeamId를 싣지 않는 서버(#281 전)면 지원한 팀만 보인다
 */
function teamItems(p: ParticipantDetail, teams: Team[] | undefined) {
  const find = (id: string) => teams?.find((team) => team.id === id);
  const describe = (id: string) => {
    const team = find(id);
    if (!team) return '팀';
    return [
      team.name,
      TEAM_ORIGIN_LABELS[team.origin],
      team.leaderId === p.userId ? '팀장' : null,
    ]
      .filter(Boolean)
      .join(' · ');
  };
  const current =
    p.currentTeamId !== undefined ? p.currentTeamId : (p.teamId ?? null);
  const applied = p.teamId ?? null;
  const items = [{ label: '팀', value: current ? describe(current) : '없음' }];
  if (applied && applied !== current)
    items.push({
      label: '지원한 팀',
      value: `${find(applied)?.name ?? '팀'} (지금은 이 팀에 없어요)`,
    });
  return items;
}

/** 지원자 한 사람(…/participants/{userId}): 신청 상태와 선발 자리, 지원서 답, 트랙(배정) */
export function ParticipantDetailPage({
  programId,
  activityId,
  userId,
}: {
  programId: string;
  activityId: string;
  userId: string;
}) {
  const activity = useActivity(activityId);
  const participant = useParticipant(activityId, userId);
  // 팀 이름 · 꾸린 쪽. 받지 못해도 나머지는 그린다
  const teams = useActivityTeams(activityId);
  const base = `/programs/${activity.data?.programId ?? programId}/activities/${activityId}`;
  const failed = activity.isError ? activity : participant;
  const p = participant.data;
  return (
    <>
      <PageHeader title={displayName(p)} />
      <Breadcrumbs
        items={[
          { label: '프로그램', href: '/programs' },
          {
            label: activity.data?.program.name ?? '프로그램',
            href: `/programs/${activity.data?.programId ?? programId}`,
          },
          { label: activity.data?.name ?? '활동', href: base },
          { label: '참가자', href: `${base}/participants` },
          { label: displayName(p) },
        ]}
      />
      <LoadingRegion
        loading={activity.isPending || participant.isPending}
        className="flex flex-col gap-5"
      >
        {activity.data && p ? (
          <>
            <DetailList
              items={[
                {
                  label: '핸들',
                  value: p.handle ? `@${p.handle}` : '없음',
                },
                {
                  label: '상태',
                  value: APPROVAL_STATUS_LABELS[p.approvalStatus],
                },
                {
                  label: '지금 단계',
                  value: p.selection?.currentStage
                    ? (p.selection.currentStage.name ?? '선발')
                    : '없음',
                },
                {
                  label: '표시',
                  value: p.selection?.mark
                    ? `${OUTCOME_LABELS[p.selection.mark]} (발표 전)`
                    : '없음',
                },
                ...(p.approvalStatus === 'REJECTED'
                  ? [
                      {
                        label: '탈락 단계',
                        value: p.selection?.failedStage
                          ? (p.selection.failedStage.name ?? '선발')
                          : '바로 거절',
                      },
                    ]
                  : []),
                ...teamItems(p, teams.data?.items),
                { label: '신청', value: formatDateTime(p.appliedAt) },
                ...(p.decidedAt
                  ? [{ label: '결정', value: formatDateTime(p.decidedAt) }]
                  : []),
                ...(p.approvalStatus === 'APPROVED'
                  ? [
                      {
                        label: '수료',
                        value: p.completedAt
                          ? formatDateTime(p.completedAt)
                          : '아니요 (참가자 목록에서 표시해요)',
                      },
                    ]
                  : []),
              ]}
            />
            <Section title="지원서 답">
              {p.answers.length === 0 ? (
                <Text variant="body" tone="muted" className="px-1">
                  답한 질문이 없어요
                </Text>
              ) : (
                <ol className="flex flex-col gap-4">
                  {p.answers.map((answer) => (
                    <AnswerItem key={answer.questionId} answer={answer} />
                  ))}
                </ol>
              )}
            </Section>
            <AssignTracks
              key={p.trackIds.join(',')}
              activity={activity.data}
              userId={p.userId}
              trackIds={p.trackIds}
            />
          </>
        ) : failed.isError ? (
          <LoadError
            message={participationErrorMessage(
              failed.error,
              activity.isError
                ? '활동을 불러오지 못했어요'
                : '지원자를 불러오지 못했어요',
            )}
            onRetry={() => void failed.refetch()}
          />
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        )}
      </LoadingRegion>
    </>
  );
}

function AnswerItem({ answer }: { answer: Answer }) {
  return (
    <li className="flex flex-col gap-1 px-1">
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="body" weight="semibold">
          {answer.title}
        </Text>
        <Badge variant="outline" size="sm">
          {QUESTION_KIND_LABELS[answer.kind] ?? answer.kind}
        </Badge>
      </div>
      {answer.choices.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {answer.choices.map((choice) => (
            <li key={choice}>
              <Badge variant="muted">{choice}</Badge>
            </li>
          ))}
        </ul>
      ) : answer.kind === 'LINK' && answer.text ? (
        <a
          href={answer.text}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-body text-primary underline"
        >
          {answer.text}
        </a>
      ) : (
        <Text variant="body" pre className="break-words">
          {answer.text ?? ''}
        </Text>
      )}
    </li>
  );
}

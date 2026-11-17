'use client';

import { Skeleton, Text } from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import {
  participationErrorMessage,
  useParticipants,
  useSelectionSettings,
  type Participant,
} from '@/entities/participant';
import { useActivityTeams, useTeamSettings } from '@/entities/team';
import {
  ApplicantsBoard,
  ConfirmationRequests,
} from '@/features/decide-selection';
import { TeamsBoard } from '@/features/divide-teams';
import { errorMessage } from '@/shared/api';
import {
  Breadcrumbs,
  LoadError,
  LoadingRegion,
  PageHeader,
  Section,
} from '@/shared/ui';

/** 확인을 기다리거나 거절한 참여 확인 요청(선발 단계에 서지 않아 신청자 표와 따로 보인다). 확인한 요청은 참가자라 표에 남는다 */
const isOpenRequest = (participant: Participant) =>
  participant.confirmationRequest === true &&
  participant.approvalStatus !== 'APPROVED';

/**
 * 활동의 참가자(/programs/{id}/activities/{activityId}/participants, 활동 편집 화면 머리의 "참가자"):
 * 활동(단계 · 트랙 · 정원), 신청자 목록, 결과를 알리는 방식과 단계를 받은 뒤 그린다.
 * 바깥 신청 링크 활동은 앱 신청이 없어 목록을 부르지 않는다
 */
export function ParticipantsPage({
  programId,
  activityId,
}: {
  programId: string;
  activityId: string;
}) {
  const activity = useActivity(activityId);
  const app = activity.data ? activity.data.joinMode !== 'EXTERNAL' : null;
  // 확인을 기다리는 참여 확인 요청도 받아(서버 기본은 뺀다) 아래에서 따로 가른다
  const participants = useParticipants(activityId, app === true, true);
  const settings = useSelectionSettings(activityId, app === true);
  // 팀(이름 · 팀장 · 인원)과 팀 인원 범위. 받지 못해도 신청자 목록은 그린다
  const teams = useActivityTeams(activityId, app === true);
  const teamSettings = useTeamSettings(activityId);
  const base = `/programs/${activity.data?.programId ?? programId}/activities/${activityId}`;
  const rest = (participants.data?.items ?? []).filter(
    (participant) => !isOpenRequest(participant),
  );
  const failed = [activity, participants, settings].find((q) => q.isError);
  const loading =
    activity.isPending ||
    (app === true && (participants.isPending || settings.isPending));
  return (
    <>
      <PageHeader title="참가자" />
      <Breadcrumbs
        items={[
          { label: '프로그램', href: '/programs' },
          {
            label: activity.data?.program.name ?? '프로그램',
            href: `/programs/${activity.data?.programId ?? programId}`,
          },
          { label: activity.data?.name ?? '활동', href: base },
          { label: '참가자' },
        ]}
      />
      <LoadingRegion loading={loading}>
        {app === false ? (
          <Text variant="body" tone="muted">
            바깥 신청 링크 활동이라 앱에서 받은 신청이 없어요. 참여 방식을 앱
            참여로 바꾸면 신청을 받아요
          </Text>
        ) : activity.data && participants.data && settings.data ? (
          <div className="flex flex-col gap-5">
            <ConfirmationRequests
              activityId={activityId}
              requests={participants.data.items.filter(isOpenRequest)}
              canComplete={activity.data.program.mode !== 'EVENT'}
              detailHref={(userId) => `${base}/participants/${userId}`}
            />
            <ApplicantsBoard
              activity={activity.data}
              participants={rest}
              trackCounts={participants.data.trackCounts ?? []}
              teams={teams.data?.items}
              settings={settings.data}
              detailHref={(userId) => `${base}/participants/${userId}`}
            />
            {teams.data ? (
              <TeamsBoard
                activityId={activityId}
                teams={teams.data.items}
                participants={rest}
                range={{
                  min: teamSettings.data?.minMembers ?? null,
                  max: teamSettings.data?.maxMembers ?? null,
                }}
              />
            ) : (
              teams.isError && (
                <Section title="팀 나누기">
                  <LoadError
                    message={errorMessage(
                      teams.error,
                      '팀을 불러오지 못했어요',
                    )}
                    onRetry={() => void teams.refetch()}
                  />
                </Section>
              )
            )}
          </div>
        ) : failed ? (
          <LoadError
            message={participationErrorMessage(
              failed.error,
              failed === activity
                ? '활동을 불러오지 못했어요'
                : '신청자를 불러오지 못했어요',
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

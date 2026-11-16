'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, toast } from '@dearby/design-system';
import type { Activity } from '@/entities/activity';
import {
  useRefreshParticipants,
  type Participant,
  type TrackCount,
} from '@/entities/participant';
import { decideTeam, teamErrorMessage, useRefreshTeams } from '@/entities/team';
import { ApiError } from '@/shared/api';
import { ConfirmDialog } from '@/shared/ui';

type Decision = 'APPROVED' | 'REJECTED';

/**
 * 팀 단위 승인 · 거절(서버 팀 API "팀의 선발", PUT /v1/teams/{teamId}/approval): 그 팀으로 낸 신청이 모두 바뀌고 팀원마다 알림이 간다.
 * 정원은 사람 수라 승인하면 확정되는 팀원 수로 활동 정원 · 트랙 정원(trackCounts)을 먼저 견주고, 넘으면 확인을 막는다(서버도 409 FULL · TRACK_FULL)
 */
export function TeamDecision({
  activity,
  teamId,
  teamName,
  members,
  participants,
  trackCounts,
}: {
  activity: Activity;
  teamId: string;
  teamName: string;
  /** 그 팀으로 낸 신청 모두(지금 보기와 관계없이) */
  members: Participant[];
  participants: Participant[];
  trackCounts: TrackCount[];
}) {
  const [open, setOpen] = useState<Decision | null>(null);
  const refreshParticipants = useRefreshParticipants(activity.id);
  const refreshTeams = useRefreshTeams(activity.id);
  const decide = useMutation({
    mutationFn: (status: Decision) => decideTeam(teamId, status),
    onSuccess: async (_, status) => {
      await Promise.all([refreshParticipants(), refreshTeams()]);
      setOpen(null);
      toast(
        `${teamName} 팀을 ${status === 'APPROVED' ? '승인' : '거절'}했어요`,
      );
    },
    onError: (error) => {
      // 그사이 팀이 해체됐거나 지원을 취소했을 수 있다
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.code === 'TEAM_NOT_APPLIED')
      )
        void Promise.all([refreshParticipants(), refreshTeams()]);
    },
  });

  const notApproved = members.filter((p) => p.approvalStatus !== 'APPROVED');
  const notRejected = members.filter((p) => p.approvalStatus !== 'REJECTED');
  const rejected = members.filter((p) => p.approvalStatus === 'REJECTED');
  const approved = members.filter((p) => p.approvalStatus === 'APPROVED');

  // 승인하면 확정되는 사람(지금 확정이 아닌 팀원)으로 정원을 견준다
  const warning = (() => {
    if (open !== 'APPROVED') return null;
    const coming = notApproved.length;
    const problems: string[] = [];
    if (activity.capacity !== null) {
      const now = participants.filter(
        (p) => p.approvalStatus === 'APPROVED',
      ).length;
      if (now + coming > activity.capacity)
        problems.push(
          `확정되면 정원 ${activity.capacity}명을 넘어요(지금 확정 ${now}명 + 팀원 ${coming}명)`,
        );
    }
    const over = trackCounts.flatMap((track) => {
      if (track.capacity === null) return [];
      const n = notApproved.filter((p) =>
        (p.trackIds ?? []).includes(track.trackId),
      ).length;
      const after = track.confirmedCount + n;
      return n > 0 && after > track.capacity
        ? [`${track.name} ${after}/${track.capacity}명`]
        : [];
    });
    if (over.length > 0)
      problems.push(`확정되면 트랙 정원을 넘어요: ${over.join(' · ')}`);
    return problems.length > 0
      ? `${problems.join('\n')}\n이대로는 승인되지 않아요`
      : null;
  })();

  const message =
    open === 'APPROVED'
      ? [
          `팀원 ${members.length}명의 신청을 모두 확정해요${
            rejected.length > 0 ? `(거절된 ${rejected.length}명도 확정)` : ''
          }`,
          '팀원마다 결과 알림이 가요',
        ].join('\n')
      : [
          `팀원 ${members.length}명의 신청을 모두 거절해요${
            approved.length > 0 ? `(확정된 ${approved.length}명도 취소)` : ''
          }`,
          '팀원마다 결과 알림이 가요',
        ].join('\n');

  return (
    <div className="flex gap-2">
      <ConfirmDialog
        open={open === 'APPROVED'}
        onOpenChange={(next) => {
          decide.reset();
          setOpen(next ? 'APPROVED' : null);
        }}
        trigger={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`${teamName} 팀 승인`}
            disabled={notApproved.length === 0}
          >
            팀 승인
          </Button>
        }
        title={`${teamName} 팀 승인`}
        message={message}
        action="승인하기"
        variant="default"
        onConfirm={() => decide.mutate('APPROVED')}
        pending={decide.isPending}
        warning={warning}
        blocked={warning !== null}
        error={
          decide.isError
            ? teamErrorMessage(
                decide.error,
                '승인하지 못했어요. 다시 시도해 주세요',
              )
            : null
        }
      />
      <ConfirmDialog
        open={open === 'REJECTED'}
        onOpenChange={(next) => {
          decide.reset();
          setOpen(next ? 'REJECTED' : null);
        }}
        trigger={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`${teamName} 팀 거절`}
            className="text-destructive"
            disabled={notRejected.length === 0}
          >
            팀 거절
          </Button>
        }
        title={`${teamName} 팀 거절`}
        message={message}
        action="거절하기"
        variant="destructive-fill"
        onConfirm={() => decide.mutate('REJECTED')}
        pending={decide.isPending}
        error={
          decide.isError
            ? teamErrorMessage(
                decide.error,
                '거절하지 못했어요. 다시 시도해 주세요',
              )
            : null
        }
      />
    </div>
  );
}

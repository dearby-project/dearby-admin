'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, Text, toast } from '@dearby/design-system';
import {
  completeAll,
  participationErrorMessage,
  setCompletion,
  useRefreshParticipants,
  type Participant,
} from '@/entities/participant';
import { formatDateTime } from '@/shared/lib';
import { ConfirmDialog } from '@/shared/ui';

// 수료(서버 참가 기록 API "수료", 계약 02 "수료"): 확정된 참가자에게 호스트가 표시한다. 알림은 가지 않는다

/** 목록 한 줄의 수료 칸: 확정된 사람만 표시 · 지우기 */
export function CompletionCell({
  activityId,
  participant,
  name,
}: {
  activityId: string;
  participant: Participant;
  name: string;
}) {
  const refresh = useRefreshParticipants(activityId);
  const completed = Boolean(participant.completedAt);
  const toggle = useMutation({
    mutationFn: () => setCompletion(activityId, participant.userId, !completed),
    onSuccess: async () => {
      await refresh();
      toast(
        completed
          ? `수료 표시를 지웠어요: ${name}`
          : `수료로 표시했어요: ${name}`,
      );
    },
    onError: () => void refresh(),
  });
  if (participant.approvalStatus !== 'APPROVED')
    return (
      <Text variant="body" tone="muted">
        없음
      </Text>
    );
  return (
    <div className="flex flex-col items-start gap-1">
      {completed && (
        <Text variant="caption" tabular>
          {`수료 ${formatDateTime(participant.completedAt!)}`}
        </Text>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${name} ${completed ? '수료 지우기' : '수료 표시'}`}
        aria-disabled={toggle.isPending}
        className="aria-disabled:opacity-50"
        onClick={() => !toggle.isPending && toggle.mutate()}
      >
        {completed ? '수료 지우기' : '수료 표시'}
      </Button>
      {toggle.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {participationErrorMessage(
            toggle.error,
            '바꾸지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
    </div>
  );
}

/** 확정된 참가자 전원 수료(POST …/completions, userIds 없이). 누르기 전에 몇 명이 새로 수료되는지 묻는다 */
export function CompleteAllButton({
  activityId,
  participants,
}: {
  activityId: string;
  participants: Participant[];
}) {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshParticipants(activityId);
  const approved = participants.filter((p) => p.approvalStatus === 'APPROVED');
  const fresh = approved.filter((p) => !p.completedAt).length;
  const run = useMutation({
    mutationFn: () => completeAll(activityId),
    onSuccess: async (result) => {
      await refresh();
      setOpen(false);
      toast(`${result.totalCount}명을 수료로 표시했어요`);
    },
    onError: () => void refresh(),
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) run.reset();
      }}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-disabled={fresh === 0}
          className="aria-disabled:opacity-50"
          onClick={(e) => fresh === 0 && e.preventDefault()}
        >
          확정 전원 수료
        </Button>
      }
      title="확정 전원 수료"
      message={[
        `확정된 참가자 ${approved.length}명 가운데 아직 수료가 아닌 ${fresh}명을 수료로 표시해요`,
        approved.length > fresh
          ? `이미 수료인 ${approved.length - fresh}명은 그대로예요`
          : null,
        '지원자에게 알림은 가지 않아요',
      ]
        .filter(Boolean)
        .join('\n')}
      action={`${fresh}명 수료`}
      variant="default"
      onConfirm={() => run.mutate()}
      pending={run.isPending}
      error={
        run.isError
          ? participationErrorMessage(
              run.error,
              '수료로 표시하지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

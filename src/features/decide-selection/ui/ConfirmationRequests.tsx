'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { Badge, Button, Checkbox, Text, toast } from '@dearby/design-system';
import {
  decideConfirmation,
  participationErrorMessage,
  useRefreshParticipants,
  type Participant,
} from '@/entities/participant';
import { formatDateTime } from '@/shared/lib';
import { DataCell, DataRow, DataTable, Section } from '@/shared/ui';

const COLUMNS = [
  { label: '신청자', className: 'min-w-48' },
  { label: '요청 시각', className: 'w-px whitespace-nowrap' },
  { label: '상태', className: 'w-px whitespace-nowrap' },
  { label: '결정', className: 'w-px whitespace-nowrap' },
];

/**
 * 참여 확인 요청(서버 참가 기록 API "지난 활동 추가"): 회원이 이미 참여했다고 적어 낸 요청이다. 선발 단계에 서지 않아 표시 · 발표 · 승인 대기와 따로 보인다.
 * 확인하면 확정된 참가자가 되고(수료 표시는 여기서 정한다, 요청이 수료면 처음부터 켜 둔다) 거절하면 거절이다. 확인 ↔ 거절은 오갈 수 있고(거절한 요청은 "확인"만),
 * 결정은 이 주소로만 한다. 이벤트에는 수료가 없다
 */
export function ConfirmationRequests({
  activityId,
  requests,
  canComplete,
  detailHref,
}: {
  activityId: string;
  /** 확인을 기다리는 것과 거절한 것(확인한 것은 신청자 목록에 "참여 확인됨"으로 있다) */
  requests: Participant[];
  canComplete: boolean;
  detailHref: (userId: string) => string;
}) {
  if (requests.length === 0) return null;
  return (
    <Section title={`참여 확인 요청 ${requests.length}명`}>
      <Text variant="caption" tone="muted" className="px-1">
        Dearby를 쓰기 전에 참여했다고 적은 회원이에요. 확인하면 참가자가 돼요
      </Text>
      <DataTable caption="참여 확인 요청" columns={COLUMNS}>
        {requests.map((participant) => (
          <RequestRow
            key={participant.userId}
            activityId={activityId}
            participant={participant}
            canComplete={canComplete}
            href={detailHref(participant.userId)}
          />
        ))}
      </DataTable>
    </Section>
  );
}

function RequestRow({
  activityId,
  participant,
  canComplete,
  href,
}: {
  activityId: string;
  participant: Participant;
  canComplete: boolean;
  href: string;
}) {
  const name = participant.name ?? participant.handle ?? '프로필 없음';
  const rejected = participant.approvalStatus === 'REJECTED';
  const [completed, setCompleted] = useState(
    participant.requestedCompletion ?? false,
  );
  const refresh = useRefreshParticipants(activityId);
  const decide = useMutation({
    mutationFn: (status: 'APPROVED' | 'REJECTED') =>
      decideConfirmation(
        activityId,
        participant.userId,
        status,
        status === 'APPROVED' && canComplete ? completed : undefined,
      ),
    onSuccess: async (_result, status) => {
      await refresh();
      toast(
        status === 'APPROVED'
          ? `참여를 확인했어요: ${name}`
          : `참여 확인을 거절했어요: ${name}`,
      );
    },
    onError: () => void refresh(),
  });
  return (
    <DataRow>
      <DataCell header className="align-top">
        <Link
          href={href}
          className="flex flex-col rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="break-words font-semibold">{name}</span>
          {participant.handle && (
            <Text as="span" variant="caption" tone="muted">
              {`@${participant.handle}`}
            </Text>
          )}
          {participant.requestedCompletion && (
            <Text as="span" variant="caption" tone="muted">
              수료했다고 적었어요
            </Text>
          )}
        </Link>
      </DataCell>
      <DataCell className="align-top whitespace-nowrap tabular-nums">
        {formatDateTime(participant.appliedAt)}
      </DataCell>
      <DataCell className="align-top whitespace-nowrap">
        <Badge variant={rejected ? 'muted' : 'outline'}>
          {rejected ? '거절' : '확인 대기'}
        </Badge>
      </DataCell>
      <DataCell className="align-top whitespace-nowrap">
        <div className="flex flex-col items-start gap-2">
          {canComplete && (
            <label className="flex items-center gap-2 text-caption">
              <Checkbox
                checked={completed}
                onCheckedChange={(on) => setCompleted(on === true)}
              />
              수료로 표시
            </label>
          )}
          <div className="flex items-center gap-2">
            {!rejected && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${name} 참여 확인 거절`}
                aria-disabled={decide.isPending}
                className="aria-disabled:opacity-50"
                onClick={() => !decide.isPending && decide.mutate('REJECTED')}
              >
                거절
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              aria-label={`${name} 참여 확인`}
              aria-disabled={decide.isPending}
              className="aria-disabled:opacity-50"
              onClick={() => !decide.isPending && decide.mutate('APPROVED')}
            >
              확인
            </Button>
          </div>
          {decide.isError && (
            <Text variant="caption" tone="destructive" role="alert">
              {participationErrorMessage(decide.error, '결정하지 못했어요')}
            </Text>
          )}
        </div>
      </DataCell>
    </DataRow>
  );
}

'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import {
  pastRequestErrorMessage,
  rejectRequest,
  useRefreshPastRequests,
  type PastActivityRequest,
} from '@/entities/past-activity-request';
import { EditSheet } from '@/shared/ui';
import { RequestSummary } from './RequestSummary';

export const REASON_MAX = 500;

/**
 * 반려(서버 `PUT /v1/past-activity-requests/{id}/rejection`): 대기 중인 요청만. 사유(500자, 선택)를 남기면 요청한 회원이 개인 기록에서 보고,
 * 기록은 개인 기록으로 남는다. 회원에게 알림이 간다
 */
export function RejectRequest({ request }: { request: PastActivityRequest }) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title="지난 활동 요청 반려"
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-destructive"
          aria-label={`${request.name} 요청 반려하기`}
        >
          반려
        </Button>
      }
    >
      {open && <RejectForm request={request} onDone={() => setOpen(false)} />}
    </EditSheet>
  );
}

function RejectForm({
  request,
  onDone,
}: {
  request: PastActivityRequest;
  onDone: () => void;
}) {
  const [reason, setReason] = useState('');
  const refresh = useRefreshPastRequests();
  const reject = useMutation({
    mutationFn: () => rejectRequest(request.id, reason.trim() || null),
    onSuccess: async () => {
      await refresh();
      toast(`${request.name} 요청을 반려했어요`);
      onDone();
    },
    onError: () => void refresh(),
  });
  const tooLong = reason.trim().length > REASON_MAX;
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!tooLong && !reject.isPending) reject.mutate();
      }}
    >
      <RequestSummary requests={[request]} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="past-reject-reason">반려 사유(선택)</FieldLabel>
          <Textarea
            id="past-reject-reason"
            value={reason}
            rows={4}
            maxLength={REASON_MAX}
            placeholder="요청한 회원이 내 활동에서 봐요"
            onChange={(event) => setReason(event.target.value)}
          />
        </Field>
      </FieldGroup>
      <Text variant="caption" tone="muted">
        반려해도 그 회원의 개인 기록으로 남아요. 나중에 활동에 이을 수 있어요
      </Text>
      {reject.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {pastRequestErrorMessage(reject.error, '반려하지 못했어요')}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        variant="destructive-fill"
        aria-disabled={tooLong || reject.isPending}
        className="aria-disabled:opacity-50"
      >
        반려하기
      </Button>
    </form>
  );
}

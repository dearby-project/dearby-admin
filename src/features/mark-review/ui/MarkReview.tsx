'use client';

import { useMutation } from '@tanstack/react-query';
import { Button, toast } from '@dearby/design-system';
import { errorMessage, isStaleError } from '@/shared/api';
import type { ReviewedStatus, ReviewStatus } from '@/shared/lib';
import { restoreFocus } from '@/shared/ui';

const ACTIONS: readonly { status: ReviewedStatus; label: string }[] = [
  { status: 'RESOLVED', label: '처리함' },
  { status: 'DISMISSED', label: '기각' },
];

/**
 * 처리 표시 버튼(처리함 · 기각). 처리 전으로 되돌리는 길은 서버에 없지만 처리함 ↔ 기각은 고칠 수 있어서
 * 현재 상태의 버튼만 aria-disabled로 막는다(누른 버튼이 disabled가 되면 초점이 문서로 떨어진다).
 * 서버는 기록만 하므로 한 번 더 묻지 않는다. 성공하면 목록을 다시 받은 뒤 토스트를 띄우고,
 * 거르기 때문에 줄이 사라졌으면 초점을 화면 제목으로 옮긴다.
 * 다른 운영자가 먼저 처리했을 수 있는 오류(400 · 404)도 목록을 다시 받는다
 */
export function MarkReview({
  current,
  subject,
  mark,
  refresh,
}: {
  current: ReviewStatus;
  /** 화면 읽기용 대상 이름(예: "@harin_j 신고", "문의") */
  subject: string;
  mark: (status: ReviewedStatus) => Promise<unknown>;
  refresh: () => Promise<unknown>;
}) {
  const action = useMutation({
    mutationFn: mark,
    onSuccess: async (_, status) => {
      await refresh();
      toast(
        `${ACTIONS.find((a) => a.status === status)?.label}으로 표시했어요`,
      );
      restoreFocus();
    },
    onError: (error) => {
      if (isStaleError(error)) void refresh();
      toast(errorMessage(error, '표시하지 못했어요. 다시 시도해 주세요'));
    },
  });
  return (
    <div className="flex justify-end gap-2 whitespace-nowrap">
      {ACTIONS.map(({ status, label }) => (
        <Button
          key={status}
          type="button"
          variant={current === status ? 'mint' : 'outline'}
          size="sm"
          aria-disabled={current === status || action.isPending}
          aria-pressed={current === status}
          aria-label={`${subject} ${label}`}
          className="aria-disabled:opacity-50"
          onClick={() => {
            if (current !== status && !action.isPending) action.mutate(status);
          }}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

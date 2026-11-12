'use client';

import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/shared/ui';
import { rankLinkErrorMessage } from '../model/errors';
import { useRankChange } from '../model/useRankChange';

/**
 * 직급 비우기 · 떼기처럼 한 번 더 묻고 하는 일(되돌릴 수는 있어 확인 버튼은 기본 색).
 * 끝나면 직급 쿼리를 다시 받은 뒤 토스트를 띄우고 닫는다
 */
export function RankConfirm({
  title,
  message,
  action,
  run,
  done,
  failed,
  trigger,
}: {
  title: string;
  message: string;
  /** 확인 버튼 글자 */
  action: string;
  run: () => Promise<unknown>;
  done: string;
  failed: string;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const change = useRankChange(run, done, () => setOpen(false));
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) change.reset();
      }}
      trigger={trigger}
      title={title}
      message={message}
      action={action}
      variant="default"
      onConfirm={() => change.mutate()}
      pending={change.isPending}
      error={change.isError ? rankLinkErrorMessage(change.error, failed) : null}
    />
  );
}

'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, toast } from '@dearby/design-system';
import {
  collectionErrorMessage,
  dismissCandidate,
  useRefreshCollection,
  type CollectionCandidate,
} from '@/entities/collection';
import { ApiError } from '@/shared/api';
import { ConfirmDialog } from '@/shared/ui';

/** 후보 버리기: 버린 후보는 다시 올라오지 않으므로 한 번 더 묻는다 */
export function DismissCandidate({
  candidate,
}: {
  candidate: CollectionCandidate;
}) {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshCollection();
  const dismiss = useMutation({
    mutationFn: () => dismissCandidate(candidate.id),
    onSuccess: async () => {
      await refresh();
      toast('후보를 버렸어요');
      setOpen(false);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) void refresh();
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) dismiss.reset();
      }}
      trigger={
        <Button
          type="button"
          variant="outline"
          aria-label={`${candidate.name} 버리기`}
        >
          버리기
        </Button>
      }
      title="후보 버리기"
      message={`"${candidate.name}" 후보를 버려요\n버린 후보는 다시 올라오지 않아요`}
      action="버리기"
      variant="destructive-fill"
      onConfirm={() => dismiss.mutate()}
      pending={dismiss.isPending}
      error={
        dismiss.isError
          ? collectionErrorMessage(
              dismiss.error,
              '버리지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

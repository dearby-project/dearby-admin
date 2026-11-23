'use client';

import { useId } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, Text, toast } from '@dearby/design-system';
import {
  collectionErrorMessage,
  requestCollection,
  useRefreshCollection,
} from '@/entities/collection';

/**
 * 다시 수집 = 지금 수집하기(같은 API, 단추는 하나). 운영자가 누른 수집은 하루 한 번에 걸리지 않고,
 * 시리즈마다 하루 10번까지다(409 MANUAL_LIMIT_REACHED). 도는 중이면 409 COLLECTION_IN_PROGRESS.
 * 오늘 누른 횟수를 알면(runsToday · runsLimit) 단추 옆에 보이고, 오류는 단추 아래에 알린다
 */
export function RequestCollectionButton({
  programId,
  runsToday,
  runsLimit,
  variant = 'outline',
  disabled = false,
}: {
  programId: string;
  runsToday?: number;
  runsLimit?: number;
  variant?: 'outline' | 'mint';
  disabled?: boolean;
}) {
  const noteId = useId();
  const refresh = useRefreshCollection();
  const request = useMutation({
    mutationFn: () => requestCollection(programId),
    onSuccess: async () => {
      await refresh();
      toast('다시 수집을 요청했어요. 배치가 15초 안에 가져가요');
    },
    // 한도나 진행 중 같은 409는 다른 곳에서 바뀐 것이라 상태를 다시 받는다
    onError: () => void refresh(),
  });
  const limited =
    runsToday !== undefined &&
    runsLimit !== undefined &&
    runsToday >= runsLimit;
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant={variant}
          disabled={request.isPending || disabled || limited}
          aria-describedby={
            runsToday !== undefined && runsLimit !== undefined
              ? noteId
              : undefined
          }
          onClick={() => {
            request.reset();
            request.mutate();
          }}
        >
          {request.isPending ? '요청하는 중' : '다시 수집'}
        </Button>
        {runsToday !== undefined && runsLimit !== undefined && (
          <Text id={noteId} variant="caption" tone="muted" tabular>
            오늘 {runsToday}번 눌렀어요 (하루 {runsLimit}번까지)
          </Text>
        )}
      </div>
      {request.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {collectionErrorMessage(request.error, '수집을 요청하지 못했어요')}
        </Text>
      )}
    </div>
  );
}

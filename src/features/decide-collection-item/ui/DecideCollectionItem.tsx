'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, toast } from '@dearby/design-system';
import {
  collectionErrorMessage,
  dismissCollectionItem,
  publishCollectionItem,
  useRefreshCollection,
  type CollectionItem,
} from '@/entities/collection';
import { ApiError } from '@/shared/api';
import { ConfirmDialog } from '@/shared/ui';

/** 공개 · 버리기의 공통 흐름: 성공하면 모두 다시 받고 토스트 · 닫기, 409는 다른 운영자가 먼저 처리했을 수 있어 다시 받는다 */
function useItemAction(
  action: () => Promise<unknown>,
  done: string,
  close: () => void,
) {
  const refresh = useRefreshCollection();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await refresh();
      toast(done);
      close();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) void refresh();
    },
  });
}

/**
 * 확인 대기 결과의 공개 · 버리기(서버는 확인 대기가 아니면 409 ITEM_NOT_PENDING).
 * 공개는 새 기수면 활동을 만들고, 이어진 활동이 있으면 값이 있는 칸만 바꾼다. 둘 다 한 번 더 묻는다
 */
export function DecideCollectionItem({ item }: { item: CollectionItem }) {
  const [publishing, setPublishing] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const publish = useItemAction(
    () => publishCollectionItem(item.id),
    '공개했어요',
    () => setPublishing(false),
  );
  const dismiss = useItemAction(
    () => dismissCollectionItem(item.id),
    '결과를 버렸어요',
    () => setDismissing(false),
  );
  if (item.status !== 'PENDING') return null;

  return (
    <>
      <ConfirmDialog
        open={publishing}
        onOpenChange={(next) => {
          setPublishing(next);
          if (next) publish.reset();
        }}
        trigger={<Button type="button">공개</Button>}
        title="공개하기"
        message={
          item.kind === 'NEW'
            ? `${item.name}\n활동을 새로 만들어요. 바깥 신청이고, 일정은 모두 기본 일정으로 들어가요`
            : `${item.name}\n이어진 활동의 값이 있는 칸만 바꿔요. 수집이 비운 칸은 그대로 두어요`
        }
        action="공개"
        variant="default"
        onConfirm={() => publish.mutate()}
        pending={publish.isPending}
        error={
          publish.isError
            ? collectionErrorMessage(
                publish.error,
                '공개하지 못했어요. 다시 시도해 주세요',
              )
            : null
        }
      />
      <ConfirmDialog
        open={dismissing}
        onOpenChange={(next) => {
          setDismissing(next);
          if (next) dismiss.reset();
        }}
        trigger={
          <Button type="button" variant="outline" className="text-destructive">
            버리기
          </Button>
        }
        title="결과 버리기"
        message={`${item.name}\n활동에 넣지 않고 버려요. 정답 라벨은 남아요`}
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
    </>
  );
}

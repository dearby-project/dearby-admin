'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, toast } from '@dearby/design-system';
import {
  activateInstruction,
  collectionErrorMessage,
  discardInstruction,
  requestOptimization,
  useRefreshCollection,
  type CollectionInstruction,
  type InstructionScope,
} from '@/entities/collection';
import { ApiError } from '@/shared/api';
import { ConfirmDialog } from '@/shared/ui';

/** 쓰기 뒤에 모두 다시 받고 토스트 · 닫기. 409는 다른 운영자가 먼저 바꿨을 수 있어 다시 받는다 */
function useInstructionAction(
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

const versionName = (instruction: CollectionInstruction) =>
  `${instruction.version}판`;

/**
 * 판 적용(후보) · 되돌리기(물러난 판을 다시 적용). 지금 적용 중인 판은 물러나고 다음 수집부터 이 판을 쓴다.
 * 버린 판은 서버가 409 INSTRUCTION_DISCARDED로 막는다
 */
export function ActivateInstruction({
  instruction,
  size = 'sm',
}: {
  instruction: CollectionInstruction;
  size?: 'sm' | 'default';
}) {
  const [open, setOpen] = useState(false);
  const revert = instruction.status === 'RETIRED';
  const activate = useInstructionAction(
    () => activateInstruction(instruction.id),
    revert ? '이전 판으로 되돌렸어요' : '판을 적용했어요',
    () => setOpen(false),
  );
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) activate.reset();
      }}
      trigger={
        <Button
          type="button"
          variant={revert ? 'outline' : 'mint'}
          size={size}
          aria-label={`${versionName(instruction)} ${revert ? '되돌리기' : '적용'}`}
        >
          {revert ? '되돌리기' : '적용'}
        </Button>
      }
      title={revert ? '이 판으로 되돌리기' : '이 판 적용하기'}
      message={`${versionName(instruction)}을 적용해요\n지금 적용 중인 판은 물러나고, 다음 수집부터 이 판을 써요${revert ? '' : '. 물러난 판은 언제든 되돌릴 수 있어요'}`}
      action={revert ? '되돌리기' : '적용'}
      variant="default"
      onConfirm={() => activate.mutate()}
      pending={activate.isPending}
      error={
        activate.isError
          ? collectionErrorMessage(
              activate.error,
              '적용하지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

/** 후보 버리기(후보가 아니면 서버가 409 INSTRUCTION_NOT_CANDIDATE) */
export function DiscardInstruction({
  instruction,
  size = 'sm',
}: {
  instruction: CollectionInstruction;
  size?: 'sm' | 'default';
}) {
  const [open, setOpen] = useState(false);
  const discard = useInstructionAction(
    () => discardInstruction(instruction.id),
    '후보를 버렸어요',
    () => setOpen(false),
  );
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) discard.reset();
      }}
      trigger={
        <Button
          type="button"
          variant="outline"
          size={size}
          className="text-destructive"
          aria-label={`${versionName(instruction)} 버리기`}
        >
          버리기
        </Button>
      }
      title="후보 버리기"
      message={`${versionName(instruction)}을 버려요\n버린 판은 다시 적용할 수 없어요`}
      action="버리기"
      variant="destructive-fill"
      onConfirm={() => discard.mutate()}
      pending={discard.isPending}
      error={
        discard.isError
          ? collectionErrorMessage(
              discard.error,
              '버리지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

/** 최적화 실행: 정답 라벨로 지침을 고친 새 판을 배치가 만든다(공통은 모든 시리즈의 라벨, 시리즈는 그 시리즈의 라벨) */
export function RequestOptimization({
  scope,
  programId,
}: {
  scope: InstructionScope;
  programId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const request = useInstructionAction(
    () => requestOptimization(scope === 'PROGRAM' ? programId : null),
    '최적화를 요청했어요. 배치가 가져가 일치율을 재요',
    () => setOpen(false),
  );
  const blocked = scope === 'PROGRAM' && !programId;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) request.reset();
      }}
      trigger={
        <Button type="button" variant="outline" disabled={blocked}>
          최적화 실행
        </Button>
      }
      title="최적화 실행"
      message={
        scope === 'COMMON'
          ? '모든 시리즈의 정답 라벨로 공통 지침을 고친 새 판을 만들어요\n배치가 다시 수집해 일치율을 재므로 시간이 걸려요. 나아졌을 때만 후보가 돼요'
          : '이 시리즈의 정답 라벨로 시리즈 지침을 고친 새 판을 만들어요\n배치가 다시 수집해 일치율을 재므로 시간이 걸려요. 나아졌을 때만 후보가 돼요'
      }
      action="실행"
      variant="default"
      onConfirm={() => request.mutate()}
      pending={request.isPending}
      error={
        request.isError
          ? collectionErrorMessage(
              request.error,
              '최적화를 요청하지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

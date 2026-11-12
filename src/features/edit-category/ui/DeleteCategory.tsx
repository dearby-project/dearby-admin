'use client';

import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import {
  CATEGORY_KIND_LABEL,
  categoryTreeKey,
  deleteCategory,
  type CategoryKind,
  type CategoryRow,
} from '@/entities/category';
import {
  RANK_OVERVIEW_KEY,
  rankPlacesText,
  type RankOverview,
} from '@/entities/organization-rank';
import { ApiError, isStaleError } from '@/shared/api';
import { ConfirmDialog } from '@/shared/ui';
import { categoryErrorMessage } from '../model/errors';

/**
 * 분류 지우기(종류는 직무 · 직급): 확인 대화상자로 한 번 묻는다. 아래 분류가 있거나(409 HAS_CHILDREN),
 * 직무 · 직급을 고른 사람이 있거나(409 JOB_CATEGORY_IN_USE · RANK_CATEGORY_IN_USE),
 * 직급이 조직 · 종류 기본값에 붙었으면(409 RANK_CATEGORY_ATTACHED) 대화상자에 그 까닭을 보인다.
 * 붙은 곳은 직급 탭이 받은 개요(overview)에서 찾고, 409를 받으면 개요를 새로 받는다
 */
export function DeleteCategory({
  kind,
  row,
  overview,
  trigger,
}: {
  kind: CategoryKind;
  row: CategoryRow;
  /** 직급 개요(직급 탭에서만, 아직 못 받았으면 없음) */
  overview?: RankOverview;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const label = `${CATEGORY_KIND_LABEL[kind]} 분류`;
  const remove = useMutation({
    mutationFn: () => deleteCategory(kind, row.node.id),
    // 나무를 다시 받은 뒤 닫는다. 닫힐 때 지운 줄의 버튼이 이미 없어야 초점이 화면 제목으로 간다(restoreFocus)
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: categoryTreeKey(kind) });
      toast(`${label}를 지웠어요`);
      setOpen(false);
    },
    onError: (error) => {
      if (isStaleError(error))
        void queryClient.invalidateQueries({ queryKey: categoryTreeKey(kind) });
      else if (
        error instanceof ApiError &&
        error.code === 'RANK_CATEGORY_ATTACHED'
      )
        void queryClient.invalidateQueries({ queryKey: RANK_OVERVIEW_KEY });
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) remove.reset();
      }}
      trigger={trigger}
      title={`${label} 지우기`}
      message={`${row.path.join(' › ')}\n지우면 되돌릴 수 없어요`}
      action="지우기"
      variant="destructive-fill"
      onConfirm={() => remove.mutate()}
      pending={remove.isPending}
      error={
        remove.isError
          ? categoryErrorMessage(
              remove.error,
              '지우지 못했어요. 다시 시도해 주세요',
              rankPlacesText(overview, row.node.id),
            )
          : null
      }
    />
  );
}

'use client';

import { useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import {
  deleteJobCategory,
  JOB_CATEGORY_TREE_KEY,
  type JobCategoryRow,
} from '@/entities/job-category';
import { ConfirmDialog } from '@/shared/ui';
import { jobCategoryErrorMessage, staleTree } from '../model/errors';

/**
 * 직무 분류 지우기: 확인 대화상자로 한 번 묻는다. 아래 분류가 있거나(409 HAS_CHILDREN)
 * 고른 사람이 있으면(409 JOB_CATEGORY_IN_USE) 대화상자에 그 까닭을 보인다
 */
export function DeleteJobCategory({
  row,
  trigger,
}: {
  row: JobCategoryRow;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => deleteJobCategory(row.node.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: JOB_CATEGORY_TREE_KEY });
      toast('직무 분류를 지웠어요');
      setOpen(false);
    },
    onError: (error) => {
      if (staleTree(error))
        void queryClient.invalidateQueries({ queryKey: JOB_CATEGORY_TREE_KEY });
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
      title="직무 분류 지우기"
      message={`${row.path.join(' › ')}\n지우면 되돌릴 수 없어요`}
      action="지우기"
      variant="destructive-fill"
      onConfirm={() => remove.mutate()}
      pending={remove.isPending}
      error={
        remove.isError
          ? jobCategoryErrorMessage(
              remove.error,
              '지우지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

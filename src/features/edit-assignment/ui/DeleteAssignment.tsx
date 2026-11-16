'use client';

import { useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import {
  assignmentErrorMessage,
  deleteAssignment,
  useRefreshAssignments,
  type Assignment,
} from '@/entities/assignment';
import { isStaleError } from '@/shared/api';
import { ConfirmDialog } from '@/shared/ui';

/** 과제 지우기. 참가자가 낸 것도 함께 지워져 되돌릴 수 없다(빨강 채움으로 한 번 묻는다) */
export function DeleteAssignment({
  assignment,
  trigger,
  onGone,
}: {
  assignment: Assignment;
  trigger: ReactNode;
  /** 지운 뒤 부른다(제출 현황 화면이 과제 화면으로 돌아가는 데 쓴다) */
  onGone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshAssignments(assignment.activityId);
  const remove = useMutation({
    mutationFn: () => deleteAssignment(assignment.id),
    onSuccess: async () => {
      // 제출 현황 화면에서 지우면 먼저 떠나야 지운 과제의 현황을 다시 받지 않는다
      onGone?.();
      await refresh();
      setOpen(false);
      toast('과제를 지웠어요');
    },
    onError: (error) => {
      if (isStaleError(error)) void refresh();
    },
  });
  const handedIn = assignment.counts
    ? assignment.counts.submitted + assignment.counts.late
    : 0;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) remove.reset();
      }}
      trigger={trigger}
      title="과제 지우기"
      message={`${assignment.title}\n${handedIn > 0 ? `참가자가 낸 것 ${handedIn}개도 함께 지워져요. ` : ''}지우면 되돌릴 수 없어요`}
      action="지우기"
      variant="destructive-fill"
      onConfirm={() => remove.mutate()}
      pending={remove.isPending}
      error={
        remove.isError
          ? assignmentErrorMessage(
              remove.error,
              '지우지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

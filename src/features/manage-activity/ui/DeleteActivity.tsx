'use client';

import { useState, type ReactNode } from 'react';
import {
  activityErrorMessage,
  deleteActivity,
  type Activity,
} from '@/entities/activity';
import { ConfirmDialog } from '@/shared/ui';
import { useActivityAction } from '../model/action';

/** 지우기. 담은 사람(참가 기록)이 있으면 서버가 409 HAS_PARTICIPATIONS로 막고 닫으라고 안내한다 */
export function DeleteActivity({
  activity,
  trigger,
  onGone,
}: {
  activity: Pick<Activity, 'id' | 'name'>;
  trigger: ReactNode;
  /** 지운 뒤 부른다. 편집 화면이 프로그램으로 돌아가는 데 쓴다(주면 이 활동의 상세는 다시 받지 않는다) */
  onGone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const remove = useActivityAction(
    () => deleteActivity(activity.id),
    '활동을 지웠어요',
    () => {
      setOpen(false);
      onGone?.();
    },
    onGone && activity.id,
  );
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) remove.reset();
      }}
      trigger={trigger}
      title="활동 지우기"
      message={`${activity.name}\n지우면 되돌릴 수 없어요`}
      action="지우기"
      variant="destructive-fill"
      onConfirm={() => remove.mutate()}
      pending={remove.isPending}
      error={
        remove.isError
          ? activityErrorMessage(
              remove.error,
              '지우지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

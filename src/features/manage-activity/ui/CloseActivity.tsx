'use client';

import { useState, type ReactNode } from 'react';
import {
  activityErrorMessage,
  setActivityClosed,
  type Activity,
} from '@/entities/activity';
import { ConfirmDialog } from '@/shared/ui';
import { useActivityAction } from '../model/action';

/** 모집 닫기 · 다시 열기(closedAt으로 정한다). 닫으면 모집 기간과 관계없이 모집 끝이다 */
export function CloseActivity({
  activity,
  trigger,
}: {
  activity: Pick<Activity, 'id' | 'name' | 'closedAt'>;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const closed = activity.closedAt !== null;
  const toggle = useActivityAction(
    () => setActivityClosed(activity.id, !closed),
    closed ? '모집을 다시 열었어요' : '모집을 닫았어요',
    () => setOpen(false),
  );
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) toggle.reset();
      }}
      trigger={trigger}
      title={closed ? '모집 다시 열기' : '모집 닫기'}
      message={
        closed
          ? `${activity.name}\n모집 기간대로 다시 모집해요`
          : `${activity.name}\n모집 기간과 관계없이 모집을 끝내요`
      }
      action={closed ? '다시 열기' : '닫기'}
      variant="default"
      onConfirm={() => toggle.mutate()}
      pending={toggle.isPending}
      error={
        toggle.isError
          ? activityErrorMessage(
              toggle.error,
              closed
                ? '다시 열지 못했어요. 다시 시도해 주세요'
                : '닫지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

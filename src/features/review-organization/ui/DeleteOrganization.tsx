'use client';

import { useState, type ReactNode } from 'react';
import {
  deleteOrganization,
  type OrganizationSummary,
  organizationErrorMessage,
} from '@/entities/organization';
import { ConfirmDialog } from '@/shared/ui';
import { useOrganizationAction } from '../model/action';

/**
 * 지우기(아무도 고르지 않은 오타 조직 등). 현직업으로 고른 사람이 있으면 서버가 409 HAS_CURRENT_JOBS로 막고,
 * 그때는 합치기를 쓰라고 안내한다
 */
export function DeleteOrganization({
  organization,
  trigger,
  onGone,
}: {
  organization: OrganizationSummary;
  trigger: ReactNode;
  /** 지운 뒤 부른다. 상세 화면이 목록으로 돌아가는 데 쓴다(주면 이 조직의 상세는 다시 받지 않는다) */
  onGone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const remove = useOrganizationAction(
    () => deleteOrganization(organization.id),
    '조직을 지웠어요',
    () => {
      setOpen(false);
      onGone?.();
    },
    onGone && organization.id,
  );
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) remove.reset();
      }}
      trigger={trigger}
      title="조직 지우기"
      message={`${organization.name}\n지우면 되돌릴 수 없어요`}
      action="지우기"
      variant="destructive-fill"
      onConfirm={() => remove.mutate()}
      pending={remove.isPending}
      error={
        remove.isError
          ? organizationErrorMessage(
              remove.error,
              '지우지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

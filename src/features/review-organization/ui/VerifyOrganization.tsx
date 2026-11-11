'use client';

import { useState, type ReactNode } from 'react';
import {
  verifyOrganization,
  type OrganizationSummary,
} from '@/entities/organization';
import { ConfirmDialog } from '@/shared/ui';
import { organizationErrorMessage } from '../model/errors';
import { useOrganizationAction } from '../model/action';

/** 확인하기(PATCH {verified: true}). 확인하면 공개 목록에 나오고 되돌리지 않으므로 한 번 묻는다 */
export function VerifyOrganization({
  organization,
  trigger,
}: {
  organization: OrganizationSummary;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const verify = useOrganizationAction(
    () => verifyOrganization(organization.id),
    '조직을 확인했어요',
    () => setOpen(false),
  );
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) verify.reset();
      }}
      trigger={trigger}
      title="조직 확인하기"
      message={`${organization.name}\n확인하면 공개 조직 목록에 나오고 되돌릴 수 없어요`}
      action="확인하기"
      variant="default"
      onConfirm={() => verify.mutate(undefined)}
      pending={verify.isPending}
      error={
        verify.isError
          ? organizationErrorMessage(
              verify.error,
              '확인하지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

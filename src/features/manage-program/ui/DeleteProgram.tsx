'use client';

import { useState, type ReactNode } from 'react';
import {
  deleteProgram,
  programErrorMessage,
  type Program,
} from '@/entities/program';
import { ConfirmDialog } from '@/shared/ui';
import { useProgramAction } from '../model/action';

/** 지우기. 활동이 있으면 서버가 409 HAS_ACTIVITIES로 막고 활동을 먼저 지우라고 안내한다 */
export function DeleteProgram({
  program,
  trigger,
  onGone,
}: {
  program: Pick<Program, 'id' | 'name'>;
  trigger: ReactNode;
  /** 지운 뒤 부른다. 상세 화면이 목록으로 돌아가는 데 쓴다(주면 이 프로그램의 상세는 다시 받지 않는다) */
  onGone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const remove = useProgramAction(
    () => deleteProgram(program.id),
    '프로그램을 지웠어요',
    () => {
      setOpen(false);
      onGone?.();
    },
    onGone && program.id,
  );
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) remove.reset();
      }}
      trigger={trigger}
      title="프로그램 지우기"
      message={`${program.name}\n지우면 되돌릴 수 없어요`}
      action="지우기"
      variant="destructive-fill"
      onConfirm={() => remove.mutate()}
      pending={remove.isPending}
      error={
        remove.isError
          ? programErrorMessage(
              remove.error,
              '지우지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

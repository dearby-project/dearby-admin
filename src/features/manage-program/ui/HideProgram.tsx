'use client';

import { useState, type ReactNode } from 'react';
import {
  programErrorMessage,
  setProgramHidden,
  type Program,
} from '@/entities/program';
import { ConfirmDialog } from '@/shared/ui';
import { useProgramAction } from '../model/action';

/**
 * 숨기기 · 숨김 풀기(hiddenAt으로 정한다). 숨기면 발견 · 홈 · 공개 조회에서 빠지고 운영자와 운영하는 사람만 열 수 있다.
 * 숨겨도 이 상세 화면은 그대로다(운영자 토큰이면 열린다)
 */
export function HideProgram({
  program,
  trigger,
}: {
  program: Pick<Program, 'id' | 'name' | 'hiddenAt'>;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const hidden = program.hiddenAt !== null;
  const toggle = useProgramAction(
    () => setProgramHidden(program.id, !hidden),
    hidden ? '숨김을 풀었어요' : '프로그램을 숨겼어요',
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
      title={hidden ? '숨김 풀기' : '프로그램 숨기기'}
      message={
        hidden
          ? `${program.name}\n공개 범위대로 다시 보여요`
          : `${program.name}\n발견 · 홈 · 링크로 열기에서 모두 빠져요`
      }
      action={hidden ? '숨김 풀기' : '숨기기'}
      variant="default"
      onConfirm={() => toggle.mutate()}
      pending={toggle.isPending}
      error={
        toggle.isError
          ? programErrorMessage(
              toggle.error,
              hidden
                ? '숨김을 풀지 못했어요. 다시 시도해 주세요'
                : '숨기지 못했어요. 다시 시도해 주세요',
            )
          : null
      }
    />
  );
}

'use client';

import { useState, type ReactNode } from 'react';
import { EditSheet } from '@/shared/ui';
import { useRankForm } from '../model/useRankForm';
import { RankFields } from './RankFields';

/**
 * 직급 노드 하나를 골라 적용하는 시트. 종류 기본값 정하기와 조직에 붙이기가 같이 쓴다
 * (둘은 제목과 저장하는 요청만 다르다). current는 지금 붙은 노드(없으면 null)
 */
export function RankSheet({
  title,
  current,
  save,
  done,
  trigger,
}: {
  title: string;
  current: string | null;
  save: (rankId: string) => Promise<unknown>;
  /** 적용한 뒤 토스트 */
  done: string;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title={title}
      trigger={trigger}
    >
      <RankSheetForm
        current={current}
        save={save}
        done={done}
        onDone={() => setOpen(false)}
      />
    </EditSheet>
  );
}

function RankSheetForm({
  current,
  save,
  done,
  onDone,
}: {
  current: string | null;
  save: (rankId: string) => Promise<unknown>;
  done: string;
  onDone: () => void;
}) {
  const form = useRankForm({ current, save, done, onDone });
  return <RankFields form={form} submitLabel="적용하기" />;
}

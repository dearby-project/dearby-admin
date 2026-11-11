'use client';

import { useState, type ReactNode } from 'react';
import type { Program } from '@/entities/program';
import { EditSheet } from '@/shared/ui';
import { useProgramForm } from '../model/useProgramForm';
import { ProgramFields } from './ProgramFields';

/** 프로그램 만들기 · 고치기 시트. editing을 주면 고치기, 아니면 만들기(onCreated로 만든 프로그램을 받는다) */
export function ProgramSheet({
  editing,
  title,
  trigger,
  onCreated,
}: {
  editing?: Program;
  title: string;
  trigger: ReactNode;
  onCreated?: (program: Program) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title={title}
      trigger={trigger}
    >
      <ProgramForm
        editing={editing}
        onDone={(program) => {
          setOpen(false);
          if (!editing) onCreated?.(program);
        }}
      />
    </EditSheet>
  );
}

function ProgramForm({
  editing,
  onDone,
}: {
  editing?: Program;
  onDone: (program: Program) => void;
}) {
  const form = useProgramForm({ editing, onDone });
  return <ProgramFields form={form} />;
}

'use client';

import { useState, type ReactNode } from 'react';
import type {
  Organization,
  OrganizationSummary,
} from '@/entities/organization';
import { EditSheet } from '@/shared/ui';
import { useOrganizationForm } from '../model/useOrganizationForm';
import { OrganizationFields } from './OrganizationFields';

/** 조직 만들기 · 고치기 시트. editing을 주면 고치기, 아니면 만들기(parent를 주면 그 조직 아래에 만든다) */
export function OrganizationSheet({
  editing,
  parent,
  title,
  trigger,
}: {
  editing?: Organization;
  parent?: OrganizationSummary;
  title: string;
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
      <OrganizationForm
        editing={editing}
        parent={parent}
        onDone={() => setOpen(false)}
      />
    </EditSheet>
  );
}

function OrganizationForm({
  editing,
  parent,
  onDone,
}: {
  editing?: Organization;
  parent?: OrganizationSummary;
  onDone: () => void;
}) {
  const form = useOrganizationForm({ editing, parent, onDone });
  return <OrganizationFields form={form} selfId={editing?.id} />;
}

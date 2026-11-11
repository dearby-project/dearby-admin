'use client';

import type { Activity } from '@/entities/activity';
import { useActivityForm } from '../model/useActivityForm';
import { ActivityEditor } from './ActivityEditor';

/** 활동 편집기와 그 상태(조직 · 프로그램 시트처럼 기능이 폼 상태를 들고, 화면은 props만 넘긴다) */
export function ActivityEditorForm({
  programId,
  editing,
  onCreated,
}: {
  programId: string;
  editing?: Activity;
  onCreated: (activity: Activity) => void;
}) {
  const form = useActivityForm({ programId, editing, onCreated });
  return <ActivityEditor form={form} />;
}

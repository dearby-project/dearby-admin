'use client';

import type { Activity } from '@/entities/activity';
import type { Timetable } from '@/entities/timetable';
import { useTimetableForm } from '../model/useTimetableForm';
import { TimetableEditor } from './TimetableEditor';

/** 시간표 편집기와 그 상태(활동 편집기처럼 기능이 폼 상태를 들고, 화면은 props만 넘긴다) */
export function TimetableEditorForm({
  activity,
  timetable,
}: {
  activity: Activity;
  timetable: Timetable;
}) {
  const form = useTimetableForm({ activity, timetable });
  return <TimetableEditor form={form} />;
}

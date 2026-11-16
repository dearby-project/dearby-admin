import type { Metadata } from 'next';
import { TimetableEditorPage } from '@/views/timetable-editor';

export const metadata: Metadata = { title: '시간표 편집' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; activityId: string }>;
}) {
  const { id, activityId } = await params;
  return <TimetableEditorPage programId={id} activityId={activityId} />;
}

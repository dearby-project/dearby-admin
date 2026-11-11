import type { Metadata } from 'next';
import { ActivityEditorPage } from '@/views/activity-editor';

export const metadata: Metadata = { title: '활동 고치기' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; activityId: string }>;
}) {
  const { id, activityId } = await params;
  return <ActivityEditorPage programId={id} activityId={activityId} />;
}

import type { Metadata } from 'next';
import { ActivityEditorPage } from '@/views/activity-editor';

export const metadata: Metadata = { title: '활동 만들기' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ActivityEditorPage programId={id} activityId={null} />;
}

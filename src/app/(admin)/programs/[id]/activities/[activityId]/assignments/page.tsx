import type { Metadata } from 'next';
import { AssignmentsPage } from '@/views/assignments';

export const metadata: Metadata = { title: '챕터 · 과제' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; activityId: string }>;
}) {
  const { id, activityId } = await params;
  return <AssignmentsPage programId={id} activityId={activityId} />;
}

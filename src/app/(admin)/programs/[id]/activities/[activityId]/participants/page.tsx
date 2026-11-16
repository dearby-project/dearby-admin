import type { Metadata } from 'next';
import { ParticipantsPage } from '@/views/participants';

export const metadata: Metadata = { title: '참가자' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; activityId: string }>;
}) {
  const { id, activityId } = await params;
  return <ParticipantsPage programId={id} activityId={activityId} />;
}

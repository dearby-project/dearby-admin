import type { Metadata } from 'next';
import { ParticipantDetailPage } from '@/views/participant-detail';

export const metadata: Metadata = { title: '지원자' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; activityId: string; userId: string }>;
}) {
  const { id, activityId, userId } = await params;
  return (
    <ParticipantDetailPage
      programId={id}
      activityId={activityId}
      userId={userId}
    />
  );
}

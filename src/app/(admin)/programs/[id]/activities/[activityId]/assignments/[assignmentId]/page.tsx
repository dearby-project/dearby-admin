import type { Metadata } from 'next';
import { AssignmentSubmissionsPage } from '@/views/assignment-submissions';

export const metadata: Metadata = { title: '제출 현황' };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; activityId: string; assignmentId: string }>;
}) {
  const { id, activityId, assignmentId } = await params;
  return (
    <AssignmentSubmissionsPage
      programId={id}
      activityId={activityId}
      assignmentId={assignmentId}
    />
  );
}

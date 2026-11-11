'use client';

import { errorMessage } from '@/shared/api';
import { useActivityEditorPage } from '../model/useActivityEditorPage';
import { ActivityEditorView } from './ActivityEditorView';

/** 활동 만들기(/programs/{id}/activities/new) · 고치기(/programs/{id}/activities/{activityId}) */
export function ActivityEditorPage({
  programId,
  activityId,
}: {
  programId: string;
  activityId: string | null;
}) {
  const model = useActivityEditorPage(programId, activityId);
  const { program, activity } = model;
  return (
    <ActivityEditorView
      programId={programId}
      programName={program.data?.name ?? activity.data?.program.name}
      activity={activityId ? activity.data : undefined}
      creating={activityId === null}
      error={
        activity.isError
          ? errorMessage(activity.error, '활동을 불러오지 못했어요')
          : null
      }
      onRetry={() => void activity.refetch()}
      onCreated={(created) => model.toActivity(created.id)}
      onGone={model.toProgram}
    />
  );
}

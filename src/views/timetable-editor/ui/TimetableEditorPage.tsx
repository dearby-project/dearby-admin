'use client';

import Link from 'next/link';
import { Icon, Skeleton } from '@dearby/design-system';
import { useActivity } from '@/entities/activity';
import { useTimetable } from '@/entities/timetable';
import { TimetableEditorForm } from '@/features/edit-timetable';
import { errorMessage } from '@/shared/api';
import { LoadError, PageHeader } from '@/shared/ui';

/** 활동의 시간표 편집(/programs/{id}/activities/{activityId}/timetable). 활동(섹션 · 트랙)과 시간표를 받은 뒤 편집기를 그린다 */
export function TimetableEditorPage({
  programId,
  activityId,
}: {
  programId: string;
  activityId: string;
}) {
  const activity = useActivity(activityId);
  const timetable = useTimetable(activityId);
  const failed = activity.isError ? activity : timetable;
  const editorHref = `/programs/${activity.data?.programId ?? programId}/activities/${activityId}`;
  return (
    <>
      <PageHeader title="시간표" />
      <nav aria-label="경로" className="-mt-3 mb-5">
        <ol className="flex flex-wrap items-center gap-1 text-caption text-muted-foreground">
          <li>
            <Link href="/programs" className="rounded-sm hover:underline">
              프로그램
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <Icon name="chevronRight" size={12} />
            <Link
              href={`/programs/${activity.data?.programId ?? programId}`}
              className="rounded-sm hover:underline"
            >
              {activity.data?.program.name ?? '프로그램'}
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <Icon name="chevronRight" size={12} />
            <Link href={editorHref} className="rounded-sm hover:underline">
              {activity.data?.name ?? '활동'}
            </Link>
          </li>
          <li className="flex items-center gap-1" aria-current="page">
            <Icon name="chevronRight" size={12} />
            시간표
          </li>
        </ol>
      </nav>
      {activity.data && timetable.data ? (
        <TimetableEditorForm
          key={activity.data.id}
          activity={activity.data}
          timetable={timetable.data}
        />
      ) : failed.isError ? (
        <LoadError
          message={errorMessage(
            failed.error,
            activity.isError
              ? '활동을 불러오지 못했어요'
              : '시간표를 불러오지 못했어요',
          )}
          onRetry={() => void failed.refetch()}
        />
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      )}
    </>
  );
}

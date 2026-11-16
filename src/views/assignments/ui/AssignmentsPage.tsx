'use client';

import Link from 'next/link';
import { Badge, Button, Skeleton, Text } from '@dearby/design-system';
import {
  trackInfo,
  trackNames,
  useActivity,
  type Activity,
} from '@/entities/activity';
import {
  assignmentErrorMessage,
  formatMoment,
  useAssignments,
  useChapters,
  type Assignment,
  type Chapter,
} from '@/entities/assignment';
import { ChaptersSection } from '@/features/edit-chapters';
import { AssignmentSheet, DeleteAssignment } from '@/features/edit-assignment';
import {
  Breadcrumbs,
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
  Section,
} from '@/shared/ui';

/**
 * 활동의 챕터 · 과제(/programs/{id}/activities/{activityId}/assignments, 활동 편집 화면 머리의 "챕터 · 과제").
 * 챕터 편집(통째로 저장)과 과제 목록(챕터별 묶음, 챕터 없는 과제는 따로)을 그린다. 과제를 누르면 제출 현황이다.
 * 이벤트에는 챕터 · 과제가 없고(409 NOT_PROGRAM), 바깥 신청 링크 활동에는 과제가 없다(챕터는 둔다)
 */
export function AssignmentsPage({
  programId,
  activityId,
}: {
  programId: string;
  activityId: string;
}) {
  const activity = useActivity(activityId);
  const event = activity.data?.program.mode === 'EVENT';
  const app = activity.data ? activity.data.joinMode !== 'EXTERNAL' : null;
  const chapters = useChapters(activityId, activity.isSuccess && !event);
  const assignments = useAssignments(
    activityId,
    activity.isSuccess && !event && app === true,
  );
  const base = `/programs/${activity.data?.programId ?? programId}/activities/${activityId}`;
  const failed = [activity, chapters].find((q) => q.isError);
  const loading =
    activity.isPending ||
    (!event && chapters.isPending) ||
    (app === true && !event && assignments.isPending);
  const data = activity.data;
  return (
    <>
      <PageHeader
        title="챕터 · 과제"
        actions={
          data &&
          !event &&
          app &&
          chapters.data && (
            <AssignmentSheet
              activity={data}
              chapters={chapters.data.chapters}
              trigger={
                <Button type="button" icon="add">
                  과제 만들기
                </Button>
              }
            />
          )
        }
      />
      <Breadcrumbs
        items={[
          { label: '프로그램', href: '/programs' },
          {
            label: data?.program.name ?? '프로그램',
            href: `/programs/${data?.programId ?? programId}`,
          },
          { label: data?.name ?? '활동', href: base },
          { label: '챕터 · 과제' },
        ]}
      />
      <LoadingRegion loading={loading}>
        {event ? (
          <Text variant="body" tone="muted">
            이벤트에는 챕터와 과제가 없어요. 프로그램 종류가 프로그램일 때만 둘
            수 있어요
          </Text>
        ) : data && chapters.data ? (
          <div className="flex flex-col gap-5">
            <ChaptersSection
              activity={data}
              chapters={chapters.data.chapters}
            />
            <AssignmentsSection
              activity={data}
              chapters={chapters.data.chapters}
              query={assignments}
              base={base}
            />
          </div>
        ) : failed ? (
          <LoadError
            message={assignmentErrorMessage(
              failed.error,
              failed === activity
                ? '활동을 불러오지 못했어요'
                : '챕터를 불러오지 못했어요',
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
      </LoadingRegion>
    </>
  );
}

/** 과제 목록: 챕터 순서대로 묶고, 챕터 없는 과제는 맨 뒤 묶음. 묶음 안은 서버 순서(마감 순) */
function AssignmentsSection({
  activity,
  chapters,
  query,
  base,
}: {
  activity: Activity;
  chapters: Chapter[];
  query: ReturnType<typeof useAssignments>;
  base: string;
}) {
  if (activity.joinMode === 'EXTERNAL')
    return (
      <Section title="과제">
        <Text variant="body" tone="muted" className="px-1">
          바깥 신청 링크 활동에는 과제를 둘 수 없어요. 참여 방식을 앱 참여로
          바꾸면 과제를 낼 수 있어요
        </Text>
      </Section>
    );
  if (!query.data)
    return (
      <Section title="과제">
        {query.isError ? (
          <LoadError
            message={assignmentErrorMessage(
              query.error,
              '과제를 불러오지 못했어요',
            )}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <Skeleton className="h-16 w-full" />
        )}
      </Section>
    );
  const items = query.data.items;
  const known = new Set(chapters.map((c) => c.id));
  const loose = items.filter((a) => !a.chapterId || !known.has(a.chapterId));
  return (
    <Section title={`과제 ${items.length}개`}>
      <Text variant="caption" tone="muted" className="-mt-2 px-1">
        참가자는 사람마다 링크와 메모로 내요. 점수와 의견은 없고, 낸 것은
        호스트만 봐요. 과제를 누르면 제출 현황이에요
      </Text>
      {chapters.map((chapter) => (
        <AssignmentGroup
          key={chapter.id}
          title={chapter.name}
          chapterId={chapter.id}
          items={items.filter((a) => a.chapterId === chapter.id)}
          activity={activity}
          chapters={chapters}
          base={base}
        />
      ))}
      <AssignmentGroup
        title={chapters.length > 0 ? '챕터 없음' : '모든 과제'}
        chapterId={null}
        items={loose}
        activity={activity}
        chapters={chapters}
        base={base}
      />
    </Section>
  );
}

function AssignmentGroup({
  title,
  chapterId,
  items,
  activity,
  chapters,
  base,
}: {
  title: string;
  chapterId: string | null;
  items: Assignment[];
  activity: Activity;
  chapters: Chapter[];
  base: string;
}) {
  const tracks = trackInfo(activity);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 px-1">
        <Text as="h3" variant="body" weight="semibold" className="flex-1">
          {`${title} · ${items.length}개`}
        </Text>
        <AssignmentSheet
          activity={activity}
          chapters={chapters}
          defaultChapterId={chapterId}
          trigger={
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon="add"
              aria-label={`${title}에 과제 더하기`}
            >
              과제
            </Button>
          }
        />
      </div>
      {items.length === 0 ? (
        <Text variant="caption" tone="muted" className="px-1">
          과제가 없어요
        </Text>
      ) : (
        <DataTable
          caption={`${title} 과제`}
          columns={[
            { label: '과제' },
            { label: '마감', className: 'w-56' },
            { label: '제출', className: 'w-64' },
            { label: '동작', hidden: true, className: 'w-40' },
          ]}
        >
          {items.map((assignment) => {
            const names = trackNames(tracks, assignment.trackIds);
            const counts = assignment.counts;
            return (
              <DataRow key={assignment.id}>
                <DataCell header className="min-w-48">
                  <div className="flex flex-col gap-0.5">
                    <Link
                      href={`${base}/assignments/${assignment.id}`}
                      className="rounded-sm font-semibold hover:underline"
                    >
                      {assignment.title}
                    </Link>
                    <Text variant="caption" tone="muted">
                      {[
                        names.length > 0
                          ? `대상: ${names.join(' · ')}`
                          : '대상: 모두',
                        assignment.opensAt &&
                          `열림: ${formatMoment(assignment.opensAt, '00:00')}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </div>
                </DataCell>
                <DataCell className="whitespace-nowrap tabular-nums">
                  <div className="flex flex-col items-start gap-1">
                    {formatMoment(assignment.dueAt, '23:59')}
                    {assignment.acceptLate && (
                      <Badge variant="outline" size="sm">
                        늦은 제출 받음
                      </Badge>
                    )}
                  </div>
                </DataCell>
                <DataCell className="whitespace-nowrap tabular-nums">
                  {counts
                    ? `대상 ${counts.targets}명 · 낸 ${counts.submitted}명 · 늦게 낸 ${counts.late}명`
                    : '없음'}
                </DataCell>
                <DataCell>
                  <div className="flex justify-end gap-1">
                    <AssignmentSheet
                      activity={activity}
                      chapters={chapters}
                      editing={assignment}
                      trigger={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`${assignment.title} 고치기`}
                        >
                          고치기
                        </Button>
                      }
                    />
                    <DeleteAssignment
                      assignment={assignment}
                      trigger={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-destructive"
                          aria-label={`${assignment.title} 지우기`}
                        >
                          지우기
                        </Button>
                      }
                    />
                  </div>
                </DataCell>
              </DataRow>
            );
          })}
        </DataTable>
      )}
    </div>
  );
}

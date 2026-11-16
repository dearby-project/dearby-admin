'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Button,
  Skeleton,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '@dearby/design-system';
import { trackInfo, trackNames, useActivity } from '@/entities/activity';
import {
  assignmentErrorMessage,
  formatMoment,
  formatSubmittedAt,
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUSES,
  useAssignments,
  useChapters,
  useSubmissions,
  type SubmissionRow,
  type SubmissionStatus,
} from '@/entities/assignment';
import { AssignmentSheet, DeleteAssignment } from '@/features/edit-assignment';
import {
  Breadcrumbs,
  DataCell,
  DataRow,
  DataTable,
  DetailList,
  LoadError,
  LoadingRegion,
  PageHeader,
} from '@/shared/ui';

type Filter = 'ALL' | SubmissionStatus;
const FILTERS = ['ALL', ...SUBMISSION_STATUSES] as const;

const STATUS_BADGE: Record<
  SubmissionStatus,
  'mint' | 'outline' | 'muted' | 'destructive'
> = {
  SUBMITTED: 'mint',
  LATE: 'outline',
  NOT_SUBMITTED: 'muted',
  MISSED: 'destructive',
};

/**
 * 과제 하나의 제출 현황(/programs/{id}/activities/{activityId}/assignments/{assignmentId}): 과제 요약과
 * 대상인 확정된 참가자마다 상태(안 냄 · 냄 · 늦게 냄 · 놓침) · 낸 링크(새 탭) · 메모 · 낸 시각. 과제 한 건 조회 API가 없어 목록에서 찾는다
 */
export function AssignmentSubmissionsPage({
  programId,
  activityId,
  assignmentId,
}: {
  programId: string;
  activityId: string;
  assignmentId: string;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('ALL');
  const activity = useActivity(activityId);
  const chapters = useChapters(activityId);
  const assignments = useAssignments(activityId);
  const submissions = useSubmissions(assignmentId);
  const base = `/programs/${activity.data?.programId ?? programId}/activities/${activityId}`;
  const assignment = assignments.data?.items.find((a) => a.id === assignmentId);
  const missing = assignments.isSuccess && !assignment;
  const failed = [activity, assignments, submissions, chapters].find(
    (q) => q.isError,
  );
  const loading =
    activity.isPending ||
    assignments.isPending ||
    submissions.isPending ||
    chapters.isPending;
  const tracks = activity.data ? trackInfo(activity.data) : new Map();
  const rows = submissions.data?.items ?? [];
  const shown =
    filter === 'ALL' ? rows : rows.filter((r) => r.status === filter);
  const countOf = (f: Filter) =>
    f === 'ALL' ? rows.length : rows.filter((r) => r.status === f).length;
  const chapter = chapters.data?.chapters.find(
    (c) => c.id === assignment?.chapterId,
  );
  return (
    <>
      <PageHeader
        title={assignment?.title ?? '제출 현황'}
        actions={
          assignment &&
          activity.data &&
          chapters.data && (
            <>
              <AssignmentSheet
                activity={activity.data}
                chapters={chapters.data.chapters}
                editing={assignment}
                trigger={
                  <Button type="button" variant="outline">
                    고치기
                  </Button>
                }
              />
              <DeleteAssignment
                assignment={assignment}
                onGone={() => router.push(`${base}/assignments`)}
                trigger={
                  <Button
                    type="button"
                    variant="outline"
                    className="text-destructive"
                  >
                    지우기
                  </Button>
                }
              />
            </>
          )
        }
      />
      <Breadcrumbs
        items={[
          { label: '프로그램', href: '/programs' },
          {
            label: activity.data?.program.name ?? '프로그램',
            href: `/programs/${activity.data?.programId ?? programId}`,
          },
          { label: activity.data?.name ?? '활동', href: base },
          { label: '챕터 · 과제', href: `${base}/assignments` },
          { label: assignment?.title ?? '제출 현황' },
        ]}
      />
      <LoadingRegion loading={loading}>
        {missing ? (
          <div className="flex flex-col items-start gap-3">
            <Text variant="body" tone="muted">
              이미 지운 과제예요
            </Text>
            <Button asChild variant="outline">
              <Link href={`${base}/assignments`}>과제 목록으로</Link>
            </Button>
          </div>
        ) : failed ? (
          <LoadError
            message={assignmentErrorMessage(
              failed.error,
              failed === activity
                ? '활동을 불러오지 못했어요'
                : failed === submissions
                  ? '제출 현황을 불러오지 못했어요'
                  : '과제를 불러오지 못했어요',
            )}
            onRetry={() => void failed.refetch()}
          />
        ) : assignment && submissions.data && activity.data ? (
          <div className="flex flex-col gap-5">
            <DetailList
              items={[
                {
                  label: '마감',
                  value: `${formatMoment(assignment.dueAt, '23:59')}${assignment.acceptLate ? ' · 늦은 제출 받음' : ''}`,
                },
                {
                  label: '열리는 때',
                  value: assignment.opensAt
                    ? formatMoment(assignment.opensAt, '00:00')
                    : '바로',
                },
                { label: '챕터', value: chapter?.name ?? '없음' },
                {
                  label: '대상 트랙',
                  value:
                    trackNames(tracks, assignment.trackIds).join(' · ') ||
                    '모두',
                },
                ...(assignment.counts
                  ? [
                      {
                        label: '제출',
                        value: `대상 ${assignment.counts.targets}명 · 낸 ${assignment.counts.submitted}명 · 늦게 낸 ${assignment.counts.late}명`,
                      },
                    ]
                  : []),
                ...(assignment.howToSubmit
                  ? [
                      {
                        label: '제출 방법',
                        value: (
                          <span className="whitespace-pre-line">
                            {assignment.howToSubmit}
                          </span>
                        ),
                      },
                    ]
                  : []),
                ...(assignment.description
                  ? [
                      {
                        label: '설명',
                        value: (
                          <span className="whitespace-pre-line">
                            {assignment.description}
                          </span>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
            <ToggleGroup
              type="single"
              aria-label="상태로 거르기"
              value={filter}
              onValueChange={(next) => {
                if (next) setFilter(next as Filter);
              }}
              count={FILTERS.length}
              index={FILTERS.indexOf(filter)}
              className="w-full max-w-xl"
            >
              {FILTERS.map((f) => (
                <ToggleGroupItem key={f} value={f}>
                  {`${f === 'ALL' ? '전체' : SUBMISSION_STATUS_LABELS[f]} ${countOf(f)}`}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {rows.length === 0 ? (
              <Text variant="body" tone="muted">
                대상인 확정된 참가자가 없어요. 참가가 확정되면 여기에 보여요
              </Text>
            ) : shown.length === 0 ? (
              <Text variant="body" tone="muted">
                이 상태인 사람이 없어요
              </Text>
            ) : (
              <DataTable
                caption={`${assignment.title} 제출 현황`}
                columns={[
                  { label: '이름' },
                  { label: '상태', className: 'w-24' },
                  { label: '낸 시각', className: 'w-44' },
                  { label: '낸 것' },
                ]}
              >
                {shown.map((row) => (
                  <SubmissionLine
                    key={row.userId}
                    row={row}
                    trackLabel={trackNames(tracks, row.trackIds).join(' · ')}
                    detailHref={`${base}/participants/${row.userId}`}
                  />
                ))}
              </DataTable>
            )}
          </div>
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

function SubmissionLine({
  row,
  trackLabel,
  detailHref,
}: {
  row: SubmissionRow;
  trackLabel: string;
  detailHref: string;
}) {
  const name = row.name ?? row.handle ?? '이름 없음';
  const { submission } = row;
  return (
    <DataRow>
      <DataCell header>
        <div className="flex flex-col gap-0.5">
          <Link href={detailHref} className="rounded-sm hover:underline">
            {name}
          </Link>
          <Text variant="caption" tone="muted">
            {[row.handle && `@${row.handle}`, trackLabel]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </div>
      </DataCell>
      <DataCell>
        <Badge variant={STATUS_BADGE[row.status]}>
          {SUBMISSION_STATUS_LABELS[row.status]}
        </Badge>
      </DataCell>
      <DataCell className="whitespace-nowrap tabular-nums">
        {submission ? formatSubmittedAt(submission.submittedAt) : '없음'}
      </DataCell>
      <DataCell>
        {submission ? (
          <div className="flex flex-col gap-1">
            {submission.links.map((link) =>
              // 서버는 https만 받지만 그 밖의 주소(javascript: 등)는 링크로 만들지 않는다
              !link.startsWith('https://') ? (
                <Text key={link} variant="caption" className="break-all">
                  {link}
                </Text>
              ) : (
                <a
                  key={link}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all text-primary underline-offset-2 hover:underline"
                >
                  {link}
                  <span className="sr-only"> (새 탭)</span>
                </a>
              ),
            )}
            {submission.memo && (
              <Text variant="caption" tone="muted" pre>
                {submission.memo}
              </Text>
            )}
          </div>
        ) : (
          <Text variant="caption" tone="muted">
            없음
          </Text>
        )}
      </DataCell>
    </DataRow>
  );
}

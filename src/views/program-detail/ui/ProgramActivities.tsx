import Link from 'next/link';
import {
  Badge,
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Icon,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  JOIN_MODE_LABELS,
  labelOf,
  RECRUITMENT_STATUS_LABELS,
  type Activity,
  type ActivityPage,
  type DateRange,
} from '@/entities/activity';
import { CloseActivity, DeleteActivity } from '@/features/manage-activity';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  Pager,
} from '@/shared/ui';

const COLUMNS = [
  { label: '이름' },
  { label: '모집 기간', className: 'whitespace-nowrap' },
  { label: '모집', className: 'whitespace-nowrap' },
  { label: '참여 방식', className: 'whitespace-nowrap' },
  { label: '동작', hidden: true, className: 'w-px' },
];

const day = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  timeZone: 'UTC',
});

/** "2026. 10. 14. ~ 2026. 11. 8. 23:59". 모르는 쪽은 비우고, 둘 다 모르면 "없음" */
function rangeText({ from, to }: DateRange) {
  const one = (value: DateRange['from']) =>
    value
      ? `${day.format(new Date(`${value.date}T00:00:00Z`))}${value.time ? ` ${value.time}` : ''}`
      : '';
  if (!from && !to) return '없음';
  return `${one(from)} ~ ${one(to)}`.trim();
}

/** 프로그램 상세 아래의 활동 목록(상태 없음): 최근에 만든 순 20개씩, 줄을 누르면 편집 화면 */
export function ProgramActivities({
  programId,
  data,
  loading,
  error,
  onRetry,
  total,
  page,
  pages,
  onPage,
}: {
  programId: string;
  data: ActivityPage | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  return (
    <section aria-labelledby="activities-title" className="mt-8">
      <div className="mb-3 flex items-center gap-3">
        <Text
          id="activities-title"
          as="h2"
          variant="control"
          className="flex items-center gap-3"
        >
          활동
          {data && (
            <Text variant="body" tone="muted" tabular>
              {total}개
            </Text>
          )}
        </Text>
        <Button asChild variant="outline" size="sm" icon="add">
          <Link href={`/programs/${programId}/activities/new`}>
            활동 만들기
          </Link>
        </Button>
      </div>
      <LoadingRegion loading={loading}>
        {error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : !data ? (
          <Skeleton className="h-16 w-full" />
        ) : data.items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>아직 활동이 없어요</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption="활동" columns={COLUMNS}>
            {data.items.map((activity) => (
              <ActivityRow
                key={activity.id}
                programId={programId}
                activity={activity}
              />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
      <Pager page={page} pages={pages} onChange={onPage} />
    </section>
  );
}

function ActivityRow({
  programId,
  activity,
}: {
  programId: string;
  activity: Activity;
}) {
  const { id, name, closedAt, recruitmentStatus: status } = activity;
  return (
    <DataRow>
      <DataCell header>
        <Link
          href={`/programs/${programId}/activities/${id}`}
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="min-w-0 break-words">{name}</span>
          <Icon
            name="chevronRight"
            size={16}
            className="ml-auto shrink-0 text-muted-foreground"
          />
        </Link>
      </DataCell>
      <DataCell className="whitespace-nowrap tabular-nums">
        {rangeText(activity.recruitment)}
      </DataCell>
      <DataCell className="whitespace-nowrap">
        <Badge variant={status === 'OPEN' ? 'mint' : 'outline'}>
          {closedAt ? '닫음' : labelOf(RECRUITMENT_STATUS_LABELS, status)}
        </Badge>
      </DataCell>
      <DataCell className="whitespace-nowrap">
        {labelOf(JOIN_MODE_LABELS, activity.joinMode)}
      </DataCell>
      <DataCell>
        <div className="flex justify-end gap-2 whitespace-nowrap">
          <CloseActivity
            activity={activity}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${name} ${closedAt ? '다시 열기' : '닫기'}`}
              >
                {closedAt ? '다시 열기' : '닫기'}
              </Button>
            }
          />
          <DeleteActivity
            activity={activity}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                aria-label={`${name} 지우기`}
              >
                지우기
              </Button>
            }
          />
        </div>
      </DataCell>
    </DataRow>
  );
}

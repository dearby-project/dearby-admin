import Link from 'next/link';
import {
  Badge,
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Icon,
  Input,
  Segmented,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  ACTIVITY_SEARCH_MAX,
  formatRange,
  JOIN_MODE_LABELS,
  labelOf,
  RECRUITMENT_STATUS_LABELS,
  type ActivitySummary,
  type RecruitmentStatus,
} from '@/entities/activity';
import { ProgramLogo, type ProgramHostFilter } from '@/entities/program';
import { CloseActivity, DeleteActivity } from '@/features/manage-activity';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
  Pager,
} from '@/shared/ui';
import type { ComponentProps } from 'react';
import { ProgramFilter } from './ProgramFilter';

const STATUSES = ['ALL', 'OPEN', 'UPCOMING', 'CLOSED'] as const;
const STATUS_LABELS = { ALL: '전체', ...RECRUITMENT_STATUS_LABELS };
const HOSTS = ['ALL', 'ORGANIZATION', 'USER'] as const;
const HOST_LABELS = { ALL: '전체', ORGANIZATION: '조직', USER: '사용자' };

/** 정원 칸: 바깥 신청은 받지 않으니 "없음", 앱 참여에 정원이 없으면 "제한 없음" */
function capacityText({ joinMode, capacity }: ActivitySummary) {
  if (joinMode === 'EXTERNAL') return '없음';
  return capacity == null ? '제한 없음' : `${capacity}명`;
}

/** 활동 목록 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function ActivitiesView({
  items,
  loading,
  error,
  onRetry,
  total,
  page,
  pages,
  onPage,
  search,
  onSearch,
  filtering,
  status,
  onStatus,
  host,
  onHost,
  programFilter,
  onClearProgram,
}: {
  items: ActivitySummary[] | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  search: string;
  onSearch: (value: string) => void;
  filtering: boolean;
  status: RecruitmentStatus | null;
  onStatus: (status: RecruitmentStatus | null) => void;
  host: ProgramHostFilter;
  onHost: (host: ProgramHostFilter) => void;
  programFilter: ComponentProps<typeof ProgramFilter>;
  /** 고른 프로그램이 지워져 불러오지 못할 때 거르기를 푸는 길(없으면 undefined) */
  onClearProgram?: () => void;
}) {
  // 서버가 참여 방식 · 정원 · 닫은 시각을 싣기 전(dearby-server#195)에는 그 열과 닫기를 그리지 않는다
  const joining = items?.some((item) => item.joinMode !== undefined) ?? false;
  const columns = [
    { label: '이름' },
    { label: '모집 기간', className: 'whitespace-nowrap' },
    { label: '모집', className: 'whitespace-nowrap' },
    ...(joining
      ? [
          { label: '참여 방식', className: 'whitespace-nowrap' },
          { label: '정원', className: 'whitespace-nowrap' },
        ]
      : []),
    { label: '동작', hidden: true, className: 'w-px' },
  ];
  return (
    <>
      <PageHeader
        title="활동"
        actions={
          items && (
            <Text variant="body" tone="muted" tabular>
              {total}개
            </Text>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="이름 찾기"
          aria-label="활동 이름 찾기"
          maxLength={ACTIVITY_SEARCH_MAX}
          autoComplete="off"
          className="h-11 max-w-sm rounded-md bg-muted px-4"
        />
        <ProgramFilter {...programFilter} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          label="모집 상태"
          items={STATUSES}
          value={status ?? 'ALL'}
          labels={STATUS_LABELS}
          onChange={(value) => onStatus(value === 'ALL' ? null : value)}
          className="w-full max-w-sm"
        />
        {/* 프로그램을 고르면 서버가 여는 쪽을 보지 않으므로 숨긴다 */}
        {!programFilter.selected && (
          <Segmented
            label="여는 쪽"
            items={HOSTS}
            value={host ?? 'ALL'}
            labels={HOST_LABELS}
            onChange={(value) => onHost(value === 'ALL' ? null : value)}
            className="w-64"
          />
        )}
      </div>
      <LoadingRegion loading={loading}>
        {error ? (
          <div className="flex flex-col items-start">
            <LoadError message={error} onRetry={onRetry} />
            {onClearProgram && (
              <Button type="button" variant="outline" onClick={onClearProgram}>
                프로그램 거르기 풀기
              </Button>
            )}
          </div>
        ) : !items ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {filtering ? '찾는 활동이 없어요' : '아직 활동이 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption="활동" columns={columns}>
            {items.map((activity) => (
              <ActivityRow
                key={activity.id}
                activity={activity}
                joining={joining}
              />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
      <Pager page={page} pages={pages} onChange={onPage} />
    </>
  );
}

function ActivityRow({
  activity,
  joining,
}: {
  activity: ActivitySummary;
  joining: boolean;
}) {
  const { id, name, program, closedAt, recruitmentStatus: status } = activity;
  return (
    <DataRow>
      <DataCell header>
        <Link
          href={`/programs/${activity.programId}/activities/${id}`}
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ProgramLogo program={program} />
          <span className="flex min-w-0 flex-col">
            <span className="break-words">{name}</span>
            <Text variant="caption" tone="muted" className="break-words">
              {program.name}
            </Text>
          </span>
          <Icon
            name="chevronRight"
            size={16}
            className="ml-auto shrink-0 text-muted-foreground"
          />
        </Link>
      </DataCell>
      <DataCell className="whitespace-nowrap tabular-nums">
        {formatRange(activity.recruitment)}
      </DataCell>
      <DataCell className="whitespace-nowrap">
        <Badge variant={status === 'OPEN' ? 'mint' : 'outline'}>
          {closedAt ? '닫음' : labelOf(RECRUITMENT_STATUS_LABELS, status)}
        </Badge>
      </DataCell>
      {joining && (
        <>
          <DataCell className="whitespace-nowrap">
            {activity.joinMode
              ? labelOf(JOIN_MODE_LABELS, activity.joinMode)
              : '모름'}
          </DataCell>
          <DataCell className="whitespace-nowrap tabular-nums">
            {capacityText(activity)}
          </DataCell>
        </>
      )}
      <DataCell>
        <div className="flex justify-end gap-2 whitespace-nowrap">
          {closedAt !== undefined && (
            <CloseActivity
              activity={{ id, name, closedAt }}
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
          )}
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

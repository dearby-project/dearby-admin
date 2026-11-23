import Link from 'next/link';
import {
  Badge,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Switch,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '@dearby/design-system';
import {
  ITEM_STATUS_LABELS,
  ITEM_STATUSES,
  ItemStatusBadge,
  itemCountsText,
  RUN_TRIGGER_LABELS,
  runCallLines,
  RunStatusBadge,
  SeriesSelect,
  statEntries,
  VERDICT_LABELS,
  type CollectionItem,
  type CollectionOverview,
  type CollectionRun,
} from '@/entities/collection';
import { formatDateTime } from '@/shared/lib';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
  Pager,
} from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';
import type {
  CollectionViewKind,
  ItemFilter,
} from '../model/useCollectionPage';

const VIEW_LABELS: Record<CollectionViewKind, string> = {
  items: '결과',
  runs: '실행 기록',
  programs: '시리즈',
};
const VIEW_ORDER: CollectionViewKind[] = ['items', 'runs', 'programs'];
const FILTERS: ItemFilter[] = ['ALL', ...ITEM_STATUSES];

/** 수집 화면 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function CollectionView({
  view,
  onView,
  programId,
  onProgramId,
  filter,
  onFilter,
  unverifiedOnly,
  onUnverifiedOnly,
  items,
  runs,
  programs,
  loading,
  error,
  onRetry,
  total,
  page,
  pages,
  onPage,
}: {
  view: CollectionViewKind;
  onView: (view: CollectionViewKind) => void;
  programId: string;
  onProgramId: (programId: string) => void;
  filter: ItemFilter;
  onFilter: (filter: ItemFilter) => void;
  unverifiedOnly: boolean;
  onUnverifiedOnly: (on: boolean) => void;
  items: CollectionItem[] | undefined;
  runs: CollectionRun[] | undefined;
  programs: CollectionOverview[] | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  const shownItems = unverifiedOnly
    ? items?.filter((item) => item.evidenceVerified === false)
    : items;
  const rows =
    view === 'items' ? shownItems : view === 'runs' ? runs : programs;
  return (
    <>
      <PageHeader
        title="수집"
        actions={
          rows &&
          view !== 'programs' && (
            <Text variant="body" tone="muted" tabular>
              {total}건
            </Text>
          )
        }
      />
      <CollectionNav />
      <div className="mb-4 flex flex-col gap-3">
        <ToggleGroup
          type="single"
          aria-label="보기"
          value={view}
          onValueChange={(next) => {
            if (next) onView(next as CollectionViewKind);
          }}
          count={VIEW_ORDER.length}
          index={VIEW_ORDER.indexOf(view)}
          className="w-full max-w-sm"
        >
          {VIEW_ORDER.map((v) => (
            <ToggleGroupItem key={v} value={v}>
              {VIEW_LABELS[v]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {view !== 'programs' && (
          <div className="flex max-w-sm flex-col gap-1">
            <SeriesSelect
              value={programId}
              onChange={onProgramId}
              noneLabel="모든 시리즈"
            />
          </div>
        )}
        {view === 'items' && (
          <ToggleGroup
            type="single"
            aria-label="결과 상태"
            value={filter}
            onValueChange={(next) => {
              if (next) onFilter(next as ItemFilter);
            }}
            count={FILTERS.length}
            index={FILTERS.indexOf(filter)}
            className="w-full max-w-2xl"
          >
            {FILTERS.map((f) => (
              <ToggleGroupItem key={f} value={f}>
                {f === 'ALL' ? '전체' : ITEM_STATUS_LABELS[f]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
        {view === 'items' && (
          <div className="flex flex-col gap-1 px-1">
            <label className="flex items-center gap-2 text-body">
              <Switch
                checked={unverifiedOnly}
                onCheckedChange={onUnverifiedOnly}
              />
              근거 미확인만 보기
            </label>
            {unverifiedOnly && (
              <Text variant="caption" tone="muted">
                지금 보이는 쪽 안에서만 걸러요. 다른 쪽도 살펴보려면 쪽을 넘겨
                주세요
              </Text>
            )}
          </div>
        )}
      </div>
      <LoadingRegion loading={loading}>
        {!rows && !error ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : rows?.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {emptyTitle(view, filter, unverifiedOnly)}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : view === 'items' ? (
          <ItemsTable items={shownItems ?? []} />
        ) : view === 'runs' ? (
          <RunsTable runs={runs ?? []} />
        ) : (
          <ProgramsTable programs={programs ?? []} />
        )}
      </LoadingRegion>
      {view !== 'programs' && (
        <Pager page={page} pages={pages} onChange={onPage} />
      )}
    </>
  );
}

function emptyTitle(
  view: CollectionViewKind,
  filter: ItemFilter,
  unverifiedOnly: boolean,
) {
  if (view === 'items' && unverifiedOnly)
    return '이 쪽에는 근거 미확인 결과가 없어요';
  if (view === 'runs') return '실행 기록이 없어요';
  if (view === 'programs')
    return '자동 수집 설정이 있는 시리즈가 없어요. 시리즈 상세에서 켜 주세요';
  return filter === 'PENDING'
    ? '확인할 결과가 없어요'
    : '이 조건의 결과가 없어요';
}

const ITEM_COLUMNS = [
  { label: '이름' },
  { label: '시리즈' },
  { label: '종류', className: 'whitespace-nowrap' },
  { label: '상태', className: 'whitespace-nowrap' },
  { label: '정답', className: 'whitespace-nowrap' },
  { label: '수집한 때', className: 'whitespace-nowrap' },
];

function ItemsTable({ items }: { items: CollectionItem[] }) {
  return (
    <DataTable caption="수집 결과" columns={ITEM_COLUMNS}>
      {items.map((item) => (
        <DataRow key={item.id}>
          <DataCell header className="align-top">
            <Link
              href={`/collection/items/${item.id}`}
              className="break-words hover:underline"
            >
              {item.name}
            </Link>
            {item.evidenceVerified === false && (
              <Badge variant="destructive" className="ml-2">
                <span aria-hidden>! </span>근거 미확인
              </Badge>
            )}
          </DataCell>
          <DataCell className="align-top">
            <Link
              href={`/programs/${item.programId}`}
              className="hover:underline"
            >
              {item.programName ?? '이름 없음'}
            </Link>
          </DataCell>
          <DataCell className="align-top whitespace-nowrap">
            {item.kind === 'NEW' ? '새 기수' : '있는 활동 고침'}
          </DataCell>
          <DataCell className="align-top">
            <ItemStatusBadge status={item.status} />
          </DataCell>
          <DataCell className="align-top">
            {item.label ? (
              <Badge variant="outline">
                {VERDICT_LABELS[item.label.verdict]}
              </Badge>
            ) : (
              <Text variant="caption" tone="muted">
                없음
              </Text>
            )}
          </DataCell>
          <DataCell className="align-top whitespace-nowrap">
            <Text variant="caption" tone="muted" tabular>
              {formatDateTime(item.collectedAt)}
            </Text>
          </DataCell>
        </DataRow>
      ))}
    </DataTable>
  );
}

const RUN_COLUMNS = [
  { label: '시리즈' },
  { label: '날짜', className: 'whitespace-nowrap' },
  { label: '상태', className: 'whitespace-nowrap' },
  { label: '찾음', className: 'whitespace-nowrap text-right' },
  { label: '올림', className: 'whitespace-nowrap text-right' },
  { label: '거절', className: 'whitespace-nowrap text-right' },
  { label: '모델 · 비용', className: 'min-w-40' },
  { label: '실패 이유', className: 'min-w-48' },
];

function RunsTable({ runs }: { runs: CollectionRun[] }) {
  return (
    <DataTable caption="수집 실행 기록" columns={RUN_COLUMNS}>
      {runs.map((run) => {
        const stats = statEntries(run.stats);
        const calls = runCallLines(run.stats);
        const itemCounts = itemCountsText(run.itemCounts);
        return (
          <DataRow key={run.id}>
            <DataCell header className="align-top">
              <Link
                href={`/collection?view=items&programId=${run.programId}&status=ALL`}
                className="hover:underline"
              >
                {run.programName ?? '이름 없음'}
              </Link>
              <Text variant="caption" tone="muted" className="mt-0.5">
                {RUN_TRIGGER_LABELS[run.trigger]}
              </Text>
            </DataCell>
            <DataCell className="align-top whitespace-nowrap">
              <Text variant="body" tabular>
                {run.runDate}
              </Text>
              <Text variant="caption" tone="muted" tabular>
                {formatDateTime(run.startedAt)}
              </Text>
            </DataCell>
            <DataCell className="align-top">
              <RunStatusBadge status={run.status} />
            </DataCell>
            <DataCell className="align-top text-right tabular-nums">
              {run.foundCount}
            </DataCell>
            <DataCell className="align-top text-right tabular-nums">
              {run.uploadedCount}
              {itemCounts && (
                <Text variant="caption" tone="muted" className="mt-0.5">
                  {itemCounts}
                </Text>
              )}
            </DataCell>
            <DataCell className="align-top text-right tabular-nums">
              {run.rejectedCount}
            </DataCell>
            <DataCell className="align-top">
              <Text variant="caption" tone="muted">
                {run.model ?? '모델 기록 없음'}
              </Text>
              {stats.map((stat) => (
                <Text key={stat.label} variant="caption" tone="muted">
                  {stat.label} {stat.value}
                </Text>
              ))}
              {calls.length > 0 && (
                <details className="mt-1">
                  <summary className="cursor-pointer text-caption text-muted-foreground">
                    도구 호출 목록
                  </summary>
                  <ol className="mt-1 flex list-decimal flex-col gap-0.5 pl-5">
                    {calls.map((line, index) => (
                      <li
                        key={index}
                        className="break-all text-caption text-muted-foreground"
                      >
                        {line}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </DataCell>
            <DataCell className="align-top">
              {run.error ? (
                <Text
                  variant="caption"
                  tone="destructive"
                  className="whitespace-pre-wrap break-words"
                >
                  {run.error}
                </Text>
              ) : (
                <Text variant="caption" tone="muted">
                  없음
                </Text>
              )}
            </DataCell>
          </DataRow>
        );
      })}
    </DataTable>
  );
}

const PROGRAM_COLUMNS = [
  { label: '시리즈' },
  { label: '수집', className: 'whitespace-nowrap' },
  { label: '주기', className: 'whitespace-nowrap' },
  { label: '출처', className: 'whitespace-nowrap text-right' },
  { label: '확인 없이 공개', className: 'whitespace-nowrap' },
  { label: '마지막 실행', className: 'whitespace-nowrap' },
  { label: '확인 대기', className: 'whitespace-nowrap text-right' },
];

function ProgramsTable({ programs }: { programs: CollectionOverview[] }) {
  return (
    <DataTable caption="자동 수집 시리즈" columns={PROGRAM_COLUMNS}>
      {programs.map((row) => (
        <DataRow key={row.programId}>
          <DataCell header className="align-top">
            <Link
              href={`/programs/${row.programId}`}
              className="hover:underline"
            >
              {row.programName ?? '이름 없음'}
            </Link>
          </DataCell>
          <DataCell className="align-top">
            <Badge variant={row.settings.enabled ? 'mint' : 'outline'}>
              {row.settings.enabled ? '켜짐' : '꺼짐'}
            </Badge>
          </DataCell>
          <DataCell className="align-top whitespace-nowrap">
            {row.settings.intervalDays}일마다
          </DataCell>
          <DataCell className="align-top text-right tabular-nums">
            {row.settings.sourceUrls.length}
          </DataCell>
          <DataCell className="align-top">
            {row.settings.autoPublish ? '켜짐' : '꺼짐'}
          </DataCell>
          <DataCell className="align-top">
            {row.lastRun ? (
              <span className="flex flex-col items-start gap-1">
                <RunStatusBadge status={row.lastRun.status} />
                <Text variant="caption" tone="muted" tabular>
                  {formatDateTime(row.lastRun.startedAt)}
                </Text>
                <Text variant="caption" tone="muted" tabular>
                  찾음 {row.lastRun.foundCount} · 올림{' '}
                  {row.lastRun.uploadedCount} · 거절 {row.lastRun.rejectedCount}
                </Text>
              </span>
            ) : (
              <Text variant="caption" tone="muted">
                없음
              </Text>
            )}
          </DataCell>
          <DataCell className="align-top text-right tabular-nums">
            {row.pendingCount > 0 ? (
              <Link
                href={`/collection?view=items&programId=${row.programId}`}
                className="hover:underline"
              >
                {row.pendingCount}건
              </Link>
            ) : (
              '0건'
            )}
          </DataCell>
        </DataRow>
      ))}
    </DataTable>
  );
}

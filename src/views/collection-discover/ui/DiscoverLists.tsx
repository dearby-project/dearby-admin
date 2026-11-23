'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Input,
  Skeleton,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '@dearby/design-system';
import {
  CANDIDATE_STATUS_LABELS,
  CANDIDATE_STATUSES,
  collectionErrorMessage,
  DISCOVERY_PAGE_SIZE,
  DISCOVERY_STATUS_LABELS,
  DISCOVERY_STATUSES,
  DiscoveryStatusBadge,
  useCandidates,
  useDiscoveryTargets,
  type CandidateStatus,
  type DiscoveryTarget,
} from '@/entities/collection';
import { KIND_LABELS } from '@/entities/organization';
import { formatDateTime, useUrlParams } from '@/shared/lib';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  OptionSelect,
  Pager,
} from '@/shared/ui';
import { CandidateCard } from './CandidateCard';

type View = 'orgs' | 'candidates';
const VIEW_LABELS: Record<View, string> = {
  orgs: '대상 조직',
  candidates: '후보 확인',
};
const VIEW_ORDER: View[] = ['orgs', 'candidates'];

type CandidateFilter = CandidateStatus | 'ALL';
const DEFAULT_CANDIDATE_FILTER: CandidateFilter = 'PENDING';
const CANDIDATE_FILTERS: CandidateFilter[] = ['ALL', ...CANDIDATE_STATUSES];

const EXCLUDED_OPTIONS = [
  { value: 'true', label: '제외한 조직' },
  { value: 'false', label: '제외하지 않은 조직' },
];

/** 대상 조직 목록과 후보 확인 목록(보기 · 거르기는 주소 쿼리에 둔다) */
export function DiscoverLists() {
  const { params, update } = useUrlParams();
  const view: View =
    params.get('view') === 'candidates' ? 'candidates' : 'orgs';
  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        type="single"
        aria-label="보기"
        value={view}
        onValueChange={(next) => {
          if (next)
            update({
              view: next === 'orgs' ? null : next,
              organizationId: null,
            });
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
      {view === 'orgs' ? <TargetsList /> : <CandidatesList />}
    </div>
  );
}

function TargetsList() {
  const { params, update } = useUrlParams();
  const status = DISCOVERY_STATUSES.find((s) => s === params.get('status'));
  const excludedParam = params.get('excluded');
  const excluded =
    excludedParam === 'true' ? true : excludedParam === 'false' ? false : null;
  const urlQuery = params.get('q') ?? '';
  const [text, setText] = useState(urlQuery);
  const [page, setPage] = useState(0);
  // 입력이 멈추면 주소에 남긴다(새로 고침 · 링크 공유). 목록은 주소의 q로 받는다
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const search = (value: string) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      update({ q: value.trim() === '' ? null : value.trim() });
      setPage(0);
    }, 300);
  };

  const targets = useDiscoveryTargets(
    { status: status ?? null, excluded, q: urlQuery },
    page,
  );
  const total = targets.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / DISCOVERY_PAGE_SIZE));
  const shown = Math.min(page, pages - 1);
  if (targets.data && shown !== page) setPage(shown);

  const change = (patch: Record<string, string | null>) => {
    update(patch);
    setPage(0);
  };
  const rows = targets.data?.items;
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-xs">
          <label htmlFor="discover-q" className="sr-only">
            조직 이름 검색
          </label>
          <Input
            id="discover-q"
            inputMode="search"
            value={text}
            placeholder="조직 이름 검색"
            autoComplete="off"
            onChange={(e) => search(e.target.value)}
            className="border border-border"
          />
        </div>
        <div className="w-44">
          <OptionSelect
            label="찾기 상태로 거르기"
            value={status ?? ''}
            noneLabel="모든 상태"
            options={DISCOVERY_STATUSES.map((s) => ({
              value: s,
              label: DISCOVERY_STATUS_LABELS[s],
            }))}
            onChange={(next) => change({ status: next || null })}
          />
        </div>
        <div className="w-52">
          <OptionSelect
            label="제외 여부로 거르기"
            value={excluded === null ? '' : String(excluded)}
            noneLabel="제외 여부 모두"
            options={EXCLUDED_OPTIONS}
            onChange={(next) => change({ excluded: next || null })}
          />
        </div>
        {targets.data && (
          <Text variant="body" tone="muted" tabular className="pb-2">
            {total}곳
          </Text>
        )}
      </div>
      <Text variant="caption" tone="muted" className="px-1">
        “제외”는 다음 찾기에서만 빠져요. 이미 켜 둔 시리즈 수집은 그대로예요
      </Text>
      <LoadingRegion loading={targets.isPending}>
        {targets.isError && !rows ? (
          <LoadError
            message={collectionErrorMessage(
              targets.error,
              '대상 조직을 불러오지 못했어요',
            )}
            onRetry={() => void targets.refetch()}
          />
        ) : !rows ? (
          <ListSkeleton />
        ) : rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {status || excluded !== null || urlQuery
                  ? '이 조건의 조직이 없어요'
                  : '찾기 대상 조직이 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <TargetsTable rows={rows} />
        )}
      </LoadingRegion>
      <Pager page={shown} pages={pages} onChange={setPage} />
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-6 w-full" />
      ))}
    </div>
  );
}

const TARGET_COLUMNS = [
  { label: '조직' },
  { label: '찾기 상태', className: 'whitespace-nowrap' },
  { label: '시리즈', className: 'whitespace-nowrap text-right' },
  { label: '후보', className: 'whitespace-nowrap text-right' },
  { label: '마지막 실행', className: 'whitespace-nowrap' },
];

const sum = (counts: DiscoveryTarget['candidateCounts']) =>
  Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

function TargetsTable({ rows }: { rows: DiscoveryTarget[] }) {
  return (
    <DataTable caption="수집 대상 조직" columns={TARGET_COLUMNS}>
      {rows.map((row) => {
        const run = row.lastRun;
        const pending = row.candidateCounts.PENDING ?? 0;
        return (
          <DataRow key={row.organizationId}>
            <DataCell header className="align-top">
              <Link
                href={`/collection/discover?organizationId=${row.organizationId}`}
                className="break-words hover:underline"
              >
                {row.organizationName}
              </Link>
              <Text variant="caption" tone="muted" className="mt-0.5 block">
                {[
                  row.organizationKind &&
                    (KIND_LABELS[
                      row.organizationKind as keyof typeof KIND_LABELS
                    ] ??
                      row.organizationKind),
                  row.parentName && `상위 ${row.parentName}`,
                ]
                  .filter(Boolean)
                  .join(' · ') || '종류 정보 없음'}
              </Text>
            </DataCell>
            <DataCell className="align-top">
              <div className="flex flex-wrap gap-1">
                <DiscoveryStatusBadge
                  status={row.status}
                  label={row.statusLabel}
                />
                {row.excluded && <Badge variant="outline">제외</Badge>}
              </div>
              {row.status === 'FAILED' && row.failureCount > 0 && (
                <Text variant="caption" tone="muted" className="mt-0.5 block">
                  이어서 {row.failureCount}번 실패
                </Text>
              )}
            </DataCell>
            <DataCell className="align-top text-right tabular-nums">
              {row.programCount}
            </DataCell>
            <DataCell className="align-top text-right tabular-nums">
              {sum(row.candidateCounts)}
              {pending > 0 && (
                <Text variant="caption" tone="muted" className="mt-0.5 block">
                  확인 대기 {pending}
                </Text>
              )}
            </DataCell>
            <DataCell className="align-top whitespace-nowrap">
              {run ? (
                <Text variant="caption" tone="muted" tabular>
                  {formatDateTime(run.finishedAt ?? run.startedAt)}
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

function CandidatesList() {
  const { params, update } = useUrlParams();
  const organizationId = params.get('organizationId') ?? '';
  const raw = params.get('candidateStatus');
  const filter: CandidateFilter =
    CANDIDATE_STATUSES.find((s) => s === raw) ??
    (raw === 'ALL' ? 'ALL' : DEFAULT_CANDIDATE_FILTER);
  const [page, setPage] = useState(0);
  const candidates = useCandidates(
    {
      organizationId: organizationId || null,
      status: filter === 'ALL' ? null : filter,
    },
    page,
  );
  const total = candidates.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / DISCOVERY_PAGE_SIZE));
  const shown = Math.min(page, pages - 1);
  if (candidates.data && shown !== page) setPage(shown);
  const rows = candidates.data?.items;
  return (
    <>
      <ToggleGroup
        type="single"
        aria-label="후보 상태"
        value={filter}
        onValueChange={(next) => {
          if (!next) return;
          update({
            candidateStatus: next === DEFAULT_CANDIDATE_FILTER ? null : next,
          });
          setPage(0);
        }}
        count={CANDIDATE_FILTERS.length}
        index={CANDIDATE_FILTERS.indexOf(filter)}
        className="w-full max-w-2xl"
      >
        {CANDIDATE_FILTERS.map((f) => (
          <ToggleGroupItem key={f} value={f}>
            {f === 'ALL' ? '전체' : CANDIDATE_STATUS_LABELS[f]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {organizationId !== '' && (
        <div className="flex flex-wrap items-center gap-2 px-1">
          <Text variant="body">
            한 조직의 후보만 보고 있어요
            {rows?.[0]?.organizationName && `: ${rows[0].organizationName}`}
          </Text>
          <button
            type="button"
            onClick={() => {
              update({ organizationId: null });
              setPage(0);
            }}
            className="rounded-md text-body text-muted-foreground underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            모든 조직 보기
          </button>
        </div>
      )}
      <LoadingRegion loading={candidates.isPending}>
        {candidates.isError && !rows ? (
          <LoadError
            message={collectionErrorMessage(
              candidates.error,
              '후보를 불러오지 못했어요',
            )}
            onRetry={() => void candidates.refetch()}
          />
        ) : !rows ? (
          <ListSkeleton />
        ) : rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {filter === 'PENDING'
                  ? '확인할 후보가 없어요'
                  : '이 조건의 후보가 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-4">
            {rows.map((candidate) => (
              <li key={candidate.id}>
                <CandidateCard candidate={candidate} showOrganization />
              </li>
            ))}
          </ul>
        )}
      </LoadingRegion>
      <Pager page={shown} pages={pages} onChange={setPage} />
    </>
  );
}

'use client';

import Link from 'next/link';
import { Skeleton, Text } from '@dearby/design-system';
import {
  CANDIDATE_STATUS_LABELS,
  CANDIDATE_STATUSES,
  collectionErrorMessage,
  DISCOVERY_STATUS_LABELS,
  DISCOVERY_STATUSES,
  useDiscoveryOverview,
  type DiscoveryOverview,
} from '@/entities/collection';
import { KeywordsEditor } from '@/features/manage-discovery';
import { LoadError, LoadingRegion, Section } from '@/shared/ui';

/** 현황 카드(대상 조직 수 · 찾아 본 수 · 제외 수 · 상태별 수 · 후보 상태별 수)와 찾기 키워드 */
export function DiscoverOverview() {
  const overview = useDiscoveryOverview();
  return (
    <>
      <Section title="현황">
        <Text variant="caption" tone="muted" className="px-1">
          등록된 조직마다 한 번, 수집기가 조직 이름과 키워드로 웹을 찾아 시리즈
          후보를 올려요. 찾은 것이 없는 조직은 다음 찾기에서 빠져요
        </Text>
        <LoadingRegion loading={overview.isPending}>
          {overview.isError && !overview.data ? (
            <LoadError
              message={collectionErrorMessage(
                overview.error,
                '현황을 불러오지 못했어요',
              )}
              onRetry={() => void overview.refetch()}
            />
          ) : overview.data ? (
            <OverviewNumbers data={overview.data} />
          ) : (
            <Skeleton className="h-32 w-full" />
          )}
        </LoadingRegion>
      </Section>
      <Section title="찾기 키워드">
        <KeywordsEditor />
      </Section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border px-4 py-3">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-title font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function OverviewNumbers({ data }: { data: DiscoveryOverview }) {
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="대상 조직" value={data.targetCount} />
        <Stat label="찾아 본 조직" value={data.searchedCount} />
        <Stat label="제외한 조직" value={data.excludedCount} />
      </dl>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Text as="h3" variant="control">
            조직의 찾기 상태
          </Text>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body">
            {DISCOVERY_STATUSES.map((status) => (
              <div key={status} className="contents">
                <dt>
                  <Link
                    href={`/collection/discover?status=${status}`}
                    className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {DISCOVERY_STATUS_LABELS[status]}
                  </Link>
                </dt>
                <dd className="tabular-nums">
                  {data.statusCounts[status] ?? 0}곳
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-col gap-1">
          <Text as="h3" variant="control">
            후보
          </Text>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body">
            {CANDIDATE_STATUSES.map((status) => (
              <div key={status} className="contents">
                <dt>
                  <Link
                    href={`/collection/discover?view=candidates&candidateStatus=${status}`}
                    className="rounded-sm outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {CANDIDATE_STATUS_LABELS[status]}
                  </Link>
                </dt>
                <dd className="tabular-nums">
                  {data.candidateCounts[status] ?? 0}건
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}

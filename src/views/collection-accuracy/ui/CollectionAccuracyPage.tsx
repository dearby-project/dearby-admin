'use client';

import { Suspense } from 'react';
import { Badge, Skeleton, Text } from '@dearby/design-system';
import {
  collectionErrorMessage,
  OptimizationStatusBadge,
  percent,
  pointDelta,
  SeriesSelect,
  useCollectionAccuracy,
  type CollectionOptimization,
  type RunAccuracy,
} from '@/entities/collection';
import { formatDateTime, useUrlParams } from '@/shared/lib';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
  Section,
} from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';
import { AccuracyChart } from './AccuracyChart';

/**
 * 일치율 추이(/collection/accuracy): 실행마다 정답 라벨과 얼마나 맞았는지(그래프와 표)와 최적화 전후.
 * 시리즈는 주소 쿼리 programId에 남고, 비우면 공통 지침 최적화만 본다
 */
export function CollectionAccuracyPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="일치율" />
          <CollectionNav />
          <Skeleton className="h-64 w-full" />
        </>
      }
    >
      <AccuracyScreen />
    </Suspense>
  );
}

function AccuracyScreen() {
  const { params, update } = useUrlParams();
  const programId = params.get('programId') ?? '';
  const accuracy = useCollectionAccuracy(programId || null);
  return (
    <>
      <PageHeader title="일치율" />
      <CollectionNav />
      <div className="mb-5 flex max-w-sm flex-col gap-1">
        <SeriesSelect
          value={programId}
          onChange={(next) => update({ programId: next || null })}
          noneLabel="공통 지침(시리즈 없음)"
        />
      </div>
      <LoadingRegion loading={accuracy.isPending}>
        {accuracy.isError ? (
          <LoadError
            message={collectionErrorMessage(
              accuracy.error,
              '일치율을 불러오지 못했어요',
            )}
            onRetry={() => void accuracy.refetch()}
          />
        ) : !accuracy.data ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="flex flex-col gap-6">
            <Section title="실행별 일치율">
              {programId === '' ? (
                <Text variant="body" tone="muted" className="px-1">
                  실행별 일치율은 시리즈를 골라야 볼 수 있어요
                </Text>
              ) : accuracy.data.runs.length === 0 ? (
                <Text variant="body" tone="muted" className="px-1">
                  정답 라벨이 달린 실행이 아직 없어요. 수집 결과에 정답을 남기면
                  여기에 쌓여요
                </Text>
              ) : (
                <>
                  <AccuracyChart runs={accuracy.data.runs} />
                  <RunsTable runs={accuracy.data.runs} />
                </>
              )}
            </Section>
            <Section title="최적화 전후">
              {accuracy.data.optimizations.length === 0 ? (
                <Text variant="body" tone="muted" className="px-1">
                  최적화한 적이 없어요
                </Text>
              ) : (
                <OptimizationsTable
                  optimizations={accuracy.data.optimizations}
                />
              )}
            </Section>
          </div>
        )}
      </LoadingRegion>
    </>
  );
}

const RUN_COLUMNS = [
  { label: '실행 날짜', className: 'whitespace-nowrap' },
  { label: '라벨', className: 'whitespace-nowrap text-right' },
  { label: '견준 칸', className: 'whitespace-nowrap text-right' },
  { label: '맞은 칸', className: 'whitespace-nowrap text-right' },
  { label: '일치율', className: 'min-w-44' },
  { label: '지침 판', className: 'whitespace-nowrap' },
];

function RunsTable({ runs }: { runs: RunAccuracy[] }) {
  // 최근 실행이 위에 오게 뒤집어 보인다(서버는 오래된 것부터)
  return (
    <DataTable caption="실행별 일치율" columns={RUN_COLUMNS}>
      {[...runs].reverse().map((run) => (
        <DataRow key={run.runId}>
          <DataCell header className="whitespace-nowrap tabular-nums">
            {run.runDate}
          </DataCell>
          <DataCell className="text-right tabular-nums">
            {run.labelled}
          </DataCell>
          <DataCell className="text-right tabular-nums">
            {run.compared}
          </DataCell>
          <DataCell className="text-right tabular-nums">{run.correct}</DataCell>
          <DataCell>
            {run.accuracy === null ? (
              <Text variant="caption" tone="muted">
                견준 칸 없음
              </Text>
            ) : (
              <Bar value={run.accuracy} />
            )}
          </DataCell>
          <DataCell className="whitespace-nowrap tabular-nums">
            {[
              run.commonVersion !== null && `공통 ${run.commonVersion}판`,
              run.programVersion !== null && `시리즈 ${run.programVersion}판`,
            ]
              .filter(Boolean)
              .join(' · ') || '기록 없음'}
          </DataCell>
        </DataRow>
      ))}
    </DataTable>
  );
}

/** 0~1 막대와 숫자(색에만 기대지 않게 숫자를 함께 쓴다) */
function Bar({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="h-2 w-28 shrink-0 overflow-hidden rounded-full bg-muted"
      >
        <span
          className="block h-full rounded-full bg-mint-foreground"
          style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        />
      </span>
      <span className="tabular-nums">{percent(value)}</span>
    </span>
  );
}

const OPT_COLUMNS = [
  { label: '요청한 때', className: 'whitespace-nowrap' },
  { label: '상태', className: 'whitespace-nowrap' },
  { label: '학습용 전', className: 'min-w-44' },
  { label: '학습용 후', className: 'min-w-44' },
  { label: '확인용 전 → 후', className: 'whitespace-nowrap' },
];

function OptimizationsTable({
  optimizations,
}: {
  optimizations: CollectionOptimization[];
}) {
  return (
    <DataTable caption="최적화 전후 일치율" columns={OPT_COLUMNS}>
      {optimizations.map((o) => (
        <DataRow key={o.id}>
          <DataCell header className="whitespace-nowrap">
            <Text variant="caption" tabular>
              {formatDateTime(o.requestedAt)}
            </Text>
          </DataCell>
          <DataCell>
            <span className="flex flex-col items-start gap-1">
              <OptimizationStatusBadge status={o.status} />
              {o.fewLabels && <Badge variant="outline">라벨이 적음</Badge>}
            </span>
          </DataCell>
          <DataCell>
            {o.baseline ? (
              <Bar value={o.baseline.train.overall} />
            ) : (
              <Text variant="caption" tone="muted">
                아직 재지 않았어요
              </Text>
            )}
          </DataCell>
          <DataCell>
            {o.candidate && o.baseline ? (
              <span className="flex flex-col gap-0.5">
                <Bar value={o.candidate.train.overall} />
                <Text variant="caption" tone="muted" tabular>
                  {pointDelta(
                    o.baseline.train.overall,
                    o.candidate.train.overall,
                  )}
                </Text>
              </span>
            ) : (
              <Text variant="caption" tone="muted">
                후보 없음
              </Text>
            )}
          </DataCell>
          <DataCell className="whitespace-nowrap tabular-nums">
            {o.baseline?.holdout && o.candidate?.holdout
              ? `${percent(o.baseline.holdout.overall)} → ${percent(o.candidate.holdout.overall)}`
              : '확인용 없음'}
          </DataCell>
        </DataRow>
      ))}
    </DataTable>
  );
}

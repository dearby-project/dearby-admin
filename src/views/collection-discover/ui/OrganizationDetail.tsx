'use client';

import {
  Badge,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  collectionErrorMessage,
  DISCOVERY_TRIGGER_LABELS,
  discoveryRunSummary,
  discoveryStatusNote,
  discoveryStopReason,
  DiscoveryStatusBadge,
  runCallLines,
  RunStatusBadge,
  useDiscoveryOrganization,
  type DiscoveryRun,
  type DiscoveryTarget,
} from '@/entities/collection';
import { KIND_LABELS } from '@/entities/organization';
import {
  ReleaseExclusionButton,
  RequestDiscoveryButton,
} from '@/features/manage-discovery';
import { formatDateTime } from '@/shared/lib';
import {
  Breadcrumbs,
  DetailList,
  LoadError,
  LoadingRegion,
  Section,
} from '@/shared/ui';
import { CandidateCard } from './CandidateCard';

/** 조직 하나: 찾기 상태 · 다시 찾기 · 제외 풀기, 최근 실행 기록, 그 조직의 후보 */
export function OrganizationDetail({
  organizationId,
}: {
  organizationId: string;
}) {
  const organization = useDiscoveryOrganization(organizationId);
  const data = organization.data;
  return (
    <>
      <Breadcrumbs
        items={[
          { label: '대상 찾기', href: '/collection/discover' },
          { label: data?.target.organizationName ?? '조직' },
        ]}
      />
      <LoadingRegion loading={organization.isPending}>
        {organization.isError && !data ? (
          <LoadError
            message={collectionErrorMessage(
              organization.error,
              '조직을 불러오지 못했어요',
            )}
            onRetry={() => void organization.refetch()}
          />
        ) : !data ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <TargetSection target={data.target} />
            <Section title={`최근 실행 기록 ${data.runs.length}개`}>
              {data.runs.length === 0 ? (
                <Text variant="body" tone="muted" className="px-1">
                  아직 찾은 기록이 없어요
                </Text>
              ) : (
                <ol className="flex flex-col gap-4">
                  {data.runs.map((run) => (
                    <li key={run.id}>
                      <RunCard run={run} />
                    </li>
                  ))}
                </ol>
              )}
            </Section>
            <Section title={`후보 ${data.candidates.length}개`}>
              {data.candidates.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>이 조직의 후보가 없어요</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              ) : (
                <ul className="flex flex-col gap-4">
                  {data.candidates.map((candidate) => (
                    <li key={candidate.id}>
                      <CandidateCard candidate={candidate} />
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        )}
      </LoadingRegion>
    </>
  );
}

function TargetSection({ target }: { target: DiscoveryTarget }) {
  const busy = target.status === 'QUEUED' || target.status === 'RUNNING';
  const kind = target.organizationKind
    ? (KIND_LABELS[target.organizationKind as keyof typeof KIND_LABELS] ??
      target.organizationKind)
    : '종류 정보 없음';
  const requester =
    target.requestedByUser?.name ?? target.requestedByUser?.handle ?? null;
  return (
    <Section
      title={target.organizationName}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <DiscoveryStatusBadge
            status={target.status}
            label={target.statusLabel}
          />
          {target.excluded && <Badge variant="outline">제외</Badge>}
        </div>
      }
    >
      {/* 찾는 중에는 몇 초마다 상태를 다시 받는다. 글이 바뀌면 화면 읽기가 알린다 */}
      <p role="status" aria-live="polite" className="text-body">
        {discoveryStatusNote(target.status, target.excluded)}
      </p>
      <DetailList
        items={[
          { label: '종류', value: kind },
          ...(target.parentName
            ? [{ label: '상위 조직', value: target.parentName }]
            : []),
          { label: '시리즈', value: `${target.programCount}개` },
          {
            label: '마지막으로 찾은 때',
            value: target.searchedAt
              ? formatDateTime(target.searchedAt)
              : '아직 찾지 않았어요',
          },
          ...(target.requestedAt
            ? [
                {
                  label: '다시 찾기 요청',
                  value: `${formatDateTime(target.requestedAt)}${requester ? ` ${requester}` : ''}`,
                },
              ]
            : []),
          ...(target.failureCount > 0
            ? [
                {
                  label: '이어서 실패한 수',
                  value:
                    target.failureCount >= 3
                      ? `${target.failureCount}번 (자동으로는 더 찾지 않아요. 다시 찾기를 눌러야 해요)`
                      : `${target.failureCount}번 (6시간 뒤 자동으로 다시 해요)`,
                },
              ]
            : []),
        ]}
      />
      <div className="flex flex-wrap items-start gap-3">
        <RequestDiscoveryButton
          organizationId={target.organizationId}
          organizationName={target.organizationName}
          disabled={busy}
        />
        {target.excluded && (
          <ReleaseExclusionButton
            organizationId={target.organizationId}
            organizationName={target.organizationName}
          />
        )}
      </div>
      {target.excluded && (
        <Text variant="caption" tone="muted" className="px-1">
          제외는 다음 찾기에서만 빠져요. 이미 켜 둔 시리즈 수집은 그대로예요.
          “제외 풀기”는 표시만 바꾸고, 다시 찾으려면 “다시 찾기”를 눌러 주세요
        </Text>
      )}
    </Section>
  );
}

function RunCard({ run }: { run: DiscoveryRun }) {
  const reason = discoveryStopReason(run);
  const calls = runCallLines(run.stats);
  const summary = discoveryRunSummary(run);
  const requester = run.requestedByUser?.name ?? run.requestedByUser?.handle;
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <RunStatusBadge status={run.status} />
        <Text variant="body" tabular>
          {formatDateTime(run.startedAt)}
        </Text>
        <Text variant="caption" tone="muted">
          {DISCOVERY_TRIGGER_LABELS[run.trigger]}
          {requester ? ` · ${requester}` : ''}
        </Text>
      </div>
      <Text variant="caption" tone="muted" tabular>
        {summary || '측정 기록이 없어요'}
        {run.model ? ` · ${run.model}` : ''}
      </Text>
      <Text variant="body" tabular>
        새 후보 {run.candidateCount} · 이은 시리즈 {run.linkedCount} · 이미
        올라온 후보 {run.knownCount} · 거절 {run.rejectedCount}
      </Text>
      {run.keywords.length > 0 && (
        <Text variant="caption" tone="muted">
          키워드: {run.keywords.join(', ')}
        </Text>
      )}
      {reason && (
        <div className="flex flex-col gap-0.5">
          <Text variant="caption" tone="muted">
            검색 내역과 내지 않은 까닭(수집기가 적은 글)
          </Text>
          <Text variant="body" className="whitespace-pre-wrap break-words">
            {reason}
          </Text>
        </div>
      )}
      {run.error && (
        <Text
          variant="caption"
          tone="destructive"
          className="whitespace-pre-wrap break-words"
        >
          실패한 까닭: {run.error}
        </Text>
      )}
      {calls.length > 0 && (
        <details>
          <summary className="cursor-pointer rounded-sm text-caption text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
            도구 호출 {calls.length}회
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
    </div>
  );
}

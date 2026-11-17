'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Checkbox,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '@dearby/design-system';
import {
  PAST_REQUESTS_PAGE_SIZE,
  usePastActivityRequests,
  type PastActivityRequest,
  type PastActivityRequestStatus,
} from '@/entities/past-activity-request';
import { kindLabel } from '@/entities/program';
import {
  CreateActivity,
  LinkRequests,
  RejectRequest,
  requestOrganization,
  requestPeriod,
} from '@/features/decide-past-activity-request';
import { errorMessage } from '@/shared/api';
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

type Filter = PastActivityRequestStatus | 'ALL';
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'PENDING', label: '대기' },
  { value: 'LINKED', label: '이어짐' },
  { value: 'REJECTED', label: '반려' },
  { value: 'ALL', label: '전체' },
];
const STATUS_LABELS: Record<PastActivityRequestStatus, string> = {
  PENDING: '대기',
  LINKED: '이어짐',
  REJECTED: '반려',
};

const COLUMNS = [
  { label: '선택', className: 'w-12', hidden: true },
  { label: '활동', className: 'min-w-72' },
  { label: '요청자', className: 'w-px whitespace-nowrap' },
  { label: '요청 시각', className: 'w-px whitespace-nowrap' },
  { label: '상태', className: 'w-px whitespace-nowrap' },
];

/**
 * 지난 활동 등록 요청(/past-activity-requests, 메뉴 "지난 활동"): 회원이 "지난 활동 추가"에서 목록에 없는 활동을 적은 요청(서버 "지난 활동 추가")을
 * 먼저 적은 순(대기 순)으로 쪽을 넘기며 본다. 상태로 거르고(처음은 대기), 요청을 하나 이상 골라 이미 있는 활동에 한꺼번에 잇거나 새 활동으로 만들어 잇는다.
 * 대기 요청은 줄에서 바로 반려한다(사유 선택). 반려한 요청도 이을 수 있어 고를 수 있다. 이어진 요청은 그 활동으로 간다
 */
export function PastActivityRequestsPage() {
  const [filter, setFilter] = useState<Filter>('PENDING');
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const list = usePastActivityRequests(filter === 'ALL' ? null : filter, page);
  const items = list.data?.items;
  const total = list.data?.totalCount ?? 0;
  const pages = Math.ceil(total / PAST_REQUESTS_PAGE_SIZE);
  const selectable = (items ?? []).filter((r) => r.status !== 'LINKED');
  // 쪽을 넘기거나 거른 뒤 보이지 않는 줄은 고른 것에서 뺀다
  const chosen = selectable.filter((r) => picked.includes(r.id));
  const toggle = (id: string) =>
    setPicked((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  return (
    <>
      <PageHeader
        title="지난 활동 요청"
        actions={
          list.data && (
            <Text variant="body" tone="muted" tabular>
              {total}건
            </Text>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <ToggleGroup
          type="single"
          aria-label="요청 상태"
          value={filter}
          onValueChange={(next) => {
            if (next) {
              setFilter(next as Filter);
              setPage(0);
              setPicked([]);
            }
          }}
          count={FILTERS.length}
          index={FILTERS.findIndex((f) => f.value === filter)}
          className="w-full max-w-sm"
        >
          {FILTERS.map((f) => (
            <ToggleGroupItem key={f.value} value={f.value}>
              {f.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {chosen.length > 0 && (
          <div
            role="group"
            aria-label="고른 요청 처리"
            className="flex flex-wrap items-center gap-2"
          >
            <Text variant="body" tabular role="status">
              {chosen.length}개 선택
            </Text>
            <LinkRequests requests={chosen} onDone={() => setPicked([])} />
            <CreateActivity requests={chosen} onDone={() => setPicked([])} />
          </div>
        )}
      </div>
      <LoadingRegion loading={list.isFetching && !items}>
        {list.isError ? (
          <LoadError
            message={errorMessage(list.error, '요청을 불러오지 못했어요')}
            onRetry={() => void list.refetch()}
          />
        ) : !items ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {filter === 'PENDING'
                  ? '기다리는 요청이 없어요'
                  : '이 조건의 요청이 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <DataTable caption="지난 활동 등록 요청" columns={COLUMNS}>
              {items.map((request) => (
                <RequestRow
                  key={request.id}
                  request={request}
                  checked={picked.includes(request.id)}
                  onToggle={() => toggle(request.id)}
                />
              ))}
            </DataTable>
            <Pager
              page={page}
              pages={pages}
              onChange={(next) => {
                setPage(next);
                setPicked([]);
              }}
            />
          </>
        )}
      </LoadingRegion>
    </>
  );
}

function RequestRow({
  request,
  checked,
  onToggle,
}: {
  request: PastActivityRequest;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <DataRow>
      <DataCell className="align-top">
        {request.status !== 'LINKED' && (
          <Checkbox
            checked={checked}
            onCheckedChange={onToggle}
            aria-label={`${request.name} 고르기`}
          />
        )}
      </DataCell>
      <DataCell header className="align-top">
        <div className="flex flex-col items-start gap-1">
          <span className="break-words font-semibold">{request.name}</span>
          <Text as="span" variant="caption" tone="muted">
            {[
              requestOrganization(request),
              kindLabel(request.kind),
              requestPeriod(request),
              request.completed && '수료했다고 적음',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {request.url && (
            <a
              href={request.url}
              target="_blank"
              rel="noreferrer noopener"
              className="break-all text-caption underline"
            >
              {request.url}
            </a>
          )}
        </div>
      </DataCell>
      <DataCell className="align-top whitespace-nowrap">
        {request.requester ? (
          <div className="flex flex-col">
            <span>{request.requester.name}</span>
            <Text as="span" variant="caption" tone="muted">
              @{request.requester.handle}
            </Text>
          </div>
        ) : (
          <Text variant="caption" tone="muted">
            프로필 없음
          </Text>
        )}
      </DataCell>
      <DataCell className="align-top whitespace-nowrap">
        <Text variant="caption" tone="muted" tabular>
          {formatDateTime(request.createdAt)}
        </Text>
      </DataCell>
      <DataCell className="align-top whitespace-nowrap">
        {request.status === 'PENDING' ? (
          <RejectRequest request={request} />
        ) : (
          <div className="flex flex-col items-start gap-1">
            <Badge variant={request.status === 'LINKED' ? 'mint' : 'outline'}>
              {STATUS_LABELS[request.status]}
            </Badge>
            {request.decidedAt && (
              <Text variant="caption" tone="muted" tabular>
                {formatDateTime(request.decidedAt)}
              </Text>
            )}
            {request.status === 'REJECTED' && (
              <Text
                variant="caption"
                tone="muted"
                className="whitespace-normal"
              >
                {`반려 사유: ${request.reason ?? '없음'}`}
              </Text>
            )}
            {request.status === 'LINKED' && request.activity && (
              <Link
                href={`/programs/${request.activity.programId}/activities/${request.activity.id}`}
                className="text-caption underline"
              >
                {request.activity.name}
              </Link>
            )}
          </div>
        )}
      </DataCell>
    </DataRow>
  );
}

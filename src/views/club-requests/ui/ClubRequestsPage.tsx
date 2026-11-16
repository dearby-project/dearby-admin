'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '@dearby/design-system';
import {
  useClubRequests,
  type ClubRequest,
  type ClubRequestStatus,
} from '@/entities/club-request';
import {
  DecideClubRequest,
  OrganizationNameById,
} from '@/features/decide-club-request';
import { errorMessage } from '@/shared/api';
import { formatDateTime } from '@/shared/lib';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
} from '@/shared/ui';

type Filter = ClubRequestStatus | 'ALL';
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'PENDING', label: '대기' },
  { value: 'APPROVED', label: '승인' },
  { value: 'REJECTED', label: '거절' },
  { value: 'ALL', label: '전체' },
];
const STATUS_LABELS: Record<ClubRequestStatus, string> = {
  PENDING: '대기',
  APPROVED: '승인',
  REJECTED: '거절',
};

const COLUMNS = [
  { label: '동아리', className: 'w-[30%] min-w-56' },
  { label: '소개', className: 'min-w-64' },
  { label: '요청 시각', className: 'w-px whitespace-nowrap' },
  { label: '상태', className: 'w-px whitespace-nowrap' },
];

/**
 * 동아리 등록 요청(/club-requests, 메뉴 "승인"): 서버 "동아리 등록 요청"의 운영자 목록(최근 순, 500개까지, 쪽 없음).
 * 상태로 거르고(처음은 대기) 대기 요청을 승인 · 거절한다. 요청한 회원은 서버 응답에 없어 보이지 않는다
 */
export function ClubRequestsPage() {
  const [filter, setFilter] = useState<Filter>('PENDING');
  const list = useClubRequests(filter === 'ALL' ? null : filter);
  const items = list.data?.items;
  return (
    <>
      <PageHeader
        title="동아리 등록 요청"
        actions={
          items && (
            <Text variant="body" tone="muted" tabular>
              {items.length}건
            </Text>
          )
        }
      />
      <div className="mb-4">
        <ToggleGroup
          type="single"
          aria-label="요청 상태"
          value={filter}
          onValueChange={(next) => {
            if (next) setFilter(next as Filter);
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
          <DataTable caption="동아리 등록 요청" columns={COLUMNS}>
            {items.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
    </>
  );
}

function RequestRow({ request }: { request: ClubRequest }) {
  return (
    <DataRow>
      <DataCell header className="align-top">
        <div className="flex flex-col items-start gap-1">
          <span className="break-words font-semibold">{request.name}</span>
          <Text as="span" variant="caption" tone="muted">
            {request.parentOrganizationId ? (
              <OrganizationNameById id={request.parentOrganizationId} />
            ) : (
              '교외 · 연합 동아리'
            )}
          </Text>
          <a
            href={request.officialUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="break-all text-caption underline"
          >
            {request.officialUrl}
          </a>
        </div>
      </DataCell>
      <DataCell className="align-top">
        <Text variant="body" className="whitespace-pre-wrap break-words">
          {request.description ?? '소개 없음'}
        </Text>
        {request.status === 'REJECTED' && (
          <Text variant="caption" tone="muted" className="mt-1">
            {`거절 사유: ${request.reason ?? '없음'}`}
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
          <DecideClubRequest request={request} />
        ) : (
          <div className="flex flex-col items-start gap-1">
            <Badge variant={request.status === 'APPROVED' ? 'mint' : 'outline'}>
              {STATUS_LABELS[request.status]}
            </Badge>
            {request.decidedAt && (
              <Text variant="caption" tone="muted" tabular>
                {formatDateTime(request.decidedAt)}
              </Text>
            )}
            {request.organizationId && (
              <Link
                href={`/organizations/${request.organizationId}`}
                className="text-caption underline"
              >
                조직 보기
              </Link>
            )}
          </div>
        )}
      </DataCell>
    </DataRow>
  );
}

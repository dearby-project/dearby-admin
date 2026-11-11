'use client';

import { useState } from 'react';
import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  useUnverifiedOrganizations,
  type OrganizationSummary,
} from '@/entities/organization';
import {
  DeleteOrganization,
  MergeOrganization,
  VerifyOrganization,
} from '@/features/review-organization';
import { errorMessage } from '@/shared/api';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
} from '@/shared/ui';

const PAGE_SIZE = 50;

const COLUMNS = [
  { label: '이름' },
  { label: '동작', hidden: true, className: 'w-px' },
];

/**
 * 미확인 조직(/organizations/unverified): 사용자가 현직업을 고르며 이름으로 더한 조직을 이름 순으로 50개씩 보인다.
 * 줄마다 확인하기 · 다른 조직으로 합치기 · 지우기
 */
export function UnverifiedOrganizationsPage() {
  const [page, setPage] = useState(0);
  const list = useUnverifiedOrganizations(page, PAGE_SIZE);
  const total = list.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 처리해서 줄이 빠지면 마지막 쪽이 비어 있을 수 있다. 그때는 남은 마지막 쪽을 보인다
  const shown = Math.min(page, pages - 1);
  if (list.data && shown !== page) setPage(shown);

  return (
    <>
      <PageHeader
        title="미확인 조직"
        actions={
          list.data && (
            <Text variant="body" tone="muted" tabular>
              {total}개
            </Text>
          )
        }
      />
      <LoadingRegion loading={list.isPending}>
        {list.isPending ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : list.isError ? (
          <LoadError
            message={errorMessage(
              list.error,
              '미확인 조직을 불러오지 못했어요',
            )}
            onRetry={() => void list.refetch()}
          />
        ) : list.data.items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>확인할 조직이 없어요</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption="미확인 조직" columns={COLUMNS}>
            {list.data.items.map((organization) => (
              <OrganizationRow
                key={organization.id}
                organization={organization}
              />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
      {pages > 1 && (
        <nav
          aria-label="쪽"
          className="mt-4 flex items-center justify-end gap-3"
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={shown === 0}
            onClick={() => setPage(shown - 1)}
          >
            이전
          </Button>
          <Text variant="caption" tone="muted" tabular>
            {shown + 1} / {pages}쪽
          </Text>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={shown >= pages - 1}
            onClick={() => setPage(shown + 1)}
          >
            다음
          </Button>
        </nav>
      )}
    </>
  );
}

function OrganizationRow({
  organization,
}: {
  organization: OrganizationSummary;
}) {
  const { name } = organization;
  return (
    <DataRow>
      <DataCell header className="break-words">
        {name}
      </DataCell>
      <DataCell>
        <div className="flex justify-end gap-2 whitespace-nowrap">
          <VerifyOrganization
            organization={organization}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${name} 확인하기`}
              >
                확인하기
              </Button>
            }
          />
          <MergeOrganization
            organization={organization}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${name} 합치기`}
              >
                합치기
              </Button>
            }
          />
          <DeleteOrganization
            organization={organization}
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

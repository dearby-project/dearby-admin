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
  useCollectorTokens,
} from '@/entities/collection';
import {
  IssueCollectorToken,
  RevokeCollectorToken,
} from '@/features/manage-collector-token';
import { formatDateTime } from '@/shared/lib';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
} from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';

const COLUMNS = [
  { label: '이름' },
  { label: '앞 8자', className: 'whitespace-nowrap' },
  { label: '만든 때', className: 'whitespace-nowrap' },
  { label: '마지막 사용', className: 'whitespace-nowrap' },
  { label: '거둔 때', className: 'whitespace-nowrap' },
  { label: '동작', hidden: true, className: 'w-px' },
];

/**
 * 서비스 토큰(/collection/tokens): 수집 배치가 서버를 부를 때 쓰는 토큰의 목록 · 발급 · 거두기.
 * 발급한 값은 발급 응답에서 한 번만 보인다
 */
export function CollectorTokensPage() {
  const tokens = useCollectorTokens();
  return (
    <>
      <PageHeader title="서비스 토큰" />
      <CollectionNav />
      <div className="flex flex-col gap-6">
        <IssueCollectorToken />
        <LoadingRegion loading={tokens.isPending}>
          {tokens.isError ? (
            <LoadError
              message={collectionErrorMessage(
                tokens.error,
                '토큰을 불러오지 못했어요',
              )}
              onRetry={() => void tokens.refetch()}
            />
          ) : !tokens.data ? (
            <Skeleton className="h-32 w-full" />
          ) : tokens.data.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>발급한 토큰이 없어요</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <DataTable caption="서비스 토큰" columns={COLUMNS}>
              {tokens.data.map((token) => (
                <DataRow key={token.id}>
                  <DataCell header>
                    <span className="flex flex-wrap items-center gap-2">
                      {token.name}
                      {token.revokedAt && (
                        <Badge variant="destructive">거둠</Badge>
                      )}
                    </span>
                  </DataCell>
                  <DataCell className="font-mono">{token.hint}</DataCell>
                  <DataCell className="whitespace-nowrap">
                    <Text variant="caption" tone="muted" tabular>
                      {formatDateTime(token.createdAt)}
                    </Text>
                  </DataCell>
                  <DataCell className="whitespace-nowrap">
                    <Text variant="caption" tone="muted" tabular>
                      {token.lastUsedAt
                        ? formatDateTime(token.lastUsedAt)
                        : '쓴 적 없음'}
                    </Text>
                  </DataCell>
                  <DataCell className="whitespace-nowrap">
                    <Text variant="caption" tone="muted" tabular>
                      {token.revokedAt
                        ? formatDateTime(token.revokedAt)
                        : '없음'}
                    </Text>
                  </DataCell>
                  <DataCell>
                    {!token.revokedAt && <RevokeCollectorToken token={token} />}
                  </DataCell>
                </DataRow>
              ))}
            </DataTable>
          )}
        </LoadingRegion>
      </div>
    </>
  );
}

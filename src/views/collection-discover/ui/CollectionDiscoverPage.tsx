'use client';

import { Suspense } from 'react';
import { Skeleton } from '@dearby/design-system';
import { useUrlParams } from '@/shared/lib';
import { PageHeader } from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';
import { DiscoverOverview } from './DiscoverOverview';
import { DiscoverLists } from './DiscoverLists';
import { OrganizationDetail } from './OrganizationDetail';

/**
 * 수집 대상 찾기(/collection/discover): 조직마다 키워드 검색으로 시리즈 후보를 찾은 현황 · 키워드 · 대상 조직 · 후보 확인.
 * 화면 상태(보기 · 거르기 · 조직)는 주소 쿼리에 둔다(useSearchParams는 Suspense 안에서 읽는다).
 * 조직 하나는 organizationId가 있고 보기가 후보 확인이 아닐 때 열린다
 */
export function CollectionDiscoverPage() {
  return (
    <Suspense fallback={<DiscoverFallback />}>
      <DiscoverScreen />
    </Suspense>
  );
}

function DiscoverFallback() {
  return (
    <>
      <PageHeader title="수집" />
      <CollectionNav />
      <Skeleton className="h-64 w-full" />
    </>
  );
}

function DiscoverScreen() {
  const { params } = useUrlParams();
  const organizationId = params.get('organizationId') ?? '';
  const detail = organizationId !== '' && params.get('view') !== 'candidates';
  return (
    <>
      <PageHeader title="수집" />
      <CollectionNav />
      {detail ? (
        <OrganizationDetail organizationId={organizationId} />
      ) : (
        <div className="flex flex-col gap-6">
          <DiscoverOverview />
          <DiscoverLists />
        </div>
      )}
    </>
  );
}

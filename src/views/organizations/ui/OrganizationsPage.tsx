'use client';

import { Suspense } from 'react';
import { Skeleton } from '@dearby/design-system';
import { errorMessage } from '@/shared/api';
import { PageHeader } from '@/shared/ui';
import { CATEGORIES } from '../model/categories';
import { useOrganizationsPage } from '../model/useOrganizationsPage';
import { OrganizationsView } from './OrganizationsView';

/**
 * 조직 목록(/organizations): 갈래 나무(전체 · 학교 · 회사 · 기관 · 동아리)를 고르면 그 갈래의 최상위 조직을 이름 순 50개씩 받고,
 * 하위 조직이 있는 줄은 펼쳐 아래를 보인다. 이름 검색은 서버이고 검색 중에는 갈래 안의 평평한 목록이다.
 * 갈래 · 펼친 조직은 주소 쿼리에 남는다(useSearchParams는 Suspense 안에서 읽는다)
 */
export function OrganizationsPage() {
  return (
    <Suspense fallback={<OrganizationsFallback />}>
      <OrganizationsScreen />
    </Suspense>
  );
}

function OrganizationsFallback() {
  return (
    <>
      <PageHeader title="조직" />
      <Skeleton className="h-64 w-full" />
    </>
  );
}

function OrganizationsScreen() {
  const model = useOrganizationsPage();
  const { list } = model;
  return (
    <OrganizationsView
      data={list.data}
      loading={list.isPending || list.isPlaceholderData}
      error={
        list.isError
          ? errorMessage(list.error, '조직을 불러오지 못했어요')
          : null
      }
      onRetry={() => void list.refetch()}
      total={model.total}
      page={model.page}
      pages={model.pages}
      onPage={model.setPage}
      filter={model.filter}
      onFilter={model.setFilter}
      searching={model.searching}
      categories={CATEGORIES}
      counts={model.counts}
      category={model.category}
      onCategory={model.selectCategory}
      opened={model.opened}
      onToggle={model.toggle}
    />
  );
}

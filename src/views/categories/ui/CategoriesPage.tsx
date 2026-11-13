'use client';

import { Suspense } from 'react';
import { Skeleton } from '@dearby/design-system';
import { PageHeader } from '@/shared/ui';
import { useCategoriesPage } from '../model/useCategoriesPage';
import { CategoriesView } from './CategoriesView';

/**
 * 분류(/categories): 직무 | 직급 탭을 고르면 그 종류의 분류 나무를 표 하나로 펼쳐 보이고 만들기 · 고치기 · 지우기를 한다.
 * 탭은 주소 쿼리에 남는다(useSearchParams는 Suspense 안에서 읽는다)
 */
export function CategoriesPage() {
  return (
    <Suspense fallback={<CategoriesFallback />}>
      <CategoriesScreen />
    </Suspense>
  );
}

function CategoriesFallback() {
  return (
    <>
      <PageHeader title="분류" />
      <Skeleton className="h-64 w-full" />
    </>
  );
}

function CategoriesScreen() {
  const model = useCategoriesPage();
  return (
    <CategoriesView
      kind={model.kind}
      onKind={model.selectKind}
      rows={model.rows}
      ranks={model.ranks}
      loading={model.loading}
      error={model.error}
      onRetry={model.retry}
    />
  );
}

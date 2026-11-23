'use client';

import { Suspense } from 'react';
import { Skeleton } from '@dearby/design-system';
import { errorMessage } from '@/shared/api';
import { PageHeader } from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';
import { useCollectionPage } from '../model/useCollectionPage';
import { CollectionView } from './CollectionView';

/**
 * 수집(/collection): 시리즈별 설정 · 실행 기록 · 수집 결과를 한 화면에서 본다.
 * 보기와 거르기는 주소 쿼리에 남는다(useSearchParams는 Suspense 안에서 읽는다)
 */
export function CollectionPage() {
  return (
    <Suspense fallback={<CollectionFallback />}>
      <CollectionScreen />
    </Suspense>
  );
}

function CollectionFallback() {
  return (
    <>
      <PageHeader title="수집" />
      <CollectionNav />
      <Skeleton className="h-64 w-full" />
    </>
  );
}

function CollectionScreen() {
  const model = useCollectionPage();
  const active =
    model.view === 'items'
      ? model.items
      : model.view === 'runs'
        ? model.runs
        : model.programs;
  return (
    <CollectionView
      view={model.view}
      onView={model.setView}
      programId={model.programId}
      onProgramId={model.setProgramId}
      filter={model.filter}
      onFilter={model.setFilter}
      unverifiedOnly={model.unverifiedOnly}
      onUnverifiedOnly={model.setUnverifiedOnly}
      items={model.items.data?.items}
      runs={model.runs.data?.items}
      programs={model.programs.data}
      loading={
        active.isPending ||
        ('isPlaceholderData' in active && active.isPlaceholderData)
      }
      error={
        active.isError
          ? errorMessage(active.error, '목록을 불러오지 못했어요')
          : null
      }
      onRetry={() => void active.refetch()}
      total={model.total}
      page={model.page}
      pages={model.pages}
      onPage={model.setPage}
    />
  );
}

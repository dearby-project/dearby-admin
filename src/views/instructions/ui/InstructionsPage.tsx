'use client';

import { Suspense } from 'react';
import { Skeleton } from '@dearby/design-system';
import { collectionErrorMessage } from '@/entities/collection';
import { PageHeader } from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';
import { useInstructionsPage } from '../model/useInstructionsPage';
import { InstructionsView } from './InstructionsView';

/**
 * 지침(/collection/instructions): 공통 지침 · 시리즈 지침의 판 목록과 새 판 쓰기, 최적화 실행 · 후보 비교 · 적용 · 되돌리기, 적용 기록.
 * 범위는 주소 쿼리에 남는다(useSearchParams는 Suspense 안에서 읽는다)
 */
export function InstructionsPage() {
  return (
    <Suspense fallback={<InstructionsFallback />}>
      <InstructionsScreen />
    </Suspense>
  );
}

function InstructionsFallback() {
  return (
    <>
      <PageHeader title="지침" />
      <CollectionNav />
      <Skeleton className="h-64 w-full" />
    </>
  );
}

function InstructionsScreen() {
  const model = useInstructionsPage();
  const { history, optimizations } = model;
  return (
    <InstructionsView
      scope={model.scope}
      onScope={model.setScope}
      programId={model.programId}
      onProgramId={model.setProgramId}
      ready={model.ready}
      history={history.data}
      loading={history.isPending && model.ready}
      error={
        history.isError
          ? collectionErrorMessage(history.error, '지침을 불러오지 못했어요')
          : null
      }
      onRetry={() => void history.refetch()}
      optimizations={optimizations.data}
      optimizationsLoading={optimizations.isPending && model.ready}
      optimizationsError={
        optimizations.isError
          ? collectionErrorMessage(
              optimizations.error,
              '최적화 목록을 불러오지 못했어요',
            )
          : null
      }
      onRetryOptimizations={() => void optimizations.refetch()}
      compareId={model.compareId}
      onCompare={model.setCompareId}
    />
  );
}

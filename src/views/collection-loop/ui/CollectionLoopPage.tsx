'use client';

import { Suspense } from 'react';
import { Skeleton } from '@dearby/design-system';
import { useCollectionLoop } from '@/entities/collection';
import { errorMessage } from '@/shared/api';
import { useUrlParams } from '@/shared/lib';
import { PageHeader } from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';
import { CollectionLoopView } from './CollectionLoopView';

/**
 * 수집 되풀이(/collection/loop): 시리즈 하나의 수집 → 확인 → 방법 알아내기 → 스킬 적용 → 다시 수집을 한 화면에서 이어 간다.
 * 시리즈는 주소 쿼리(programId)에 남긴다(useSearchParams는 Suspense 안에서 읽는다)
 */
export function CollectionLoopPage() {
  return (
    <Suspense fallback={<LoopFallback />}>
      <LoopScreen />
    </Suspense>
  );
}

function LoopFallback() {
  return (
    <>
      <PageHeader title="수집" />
      <CollectionNav />
      <Skeleton className="h-64 w-full" />
    </>
  );
}

function LoopScreen() {
  const { params, update } = useUrlParams();
  const programId = params.get('programId') ?? '';
  const loop = useCollectionLoop(programId);
  return (
    <CollectionLoopView
      programId={programId}
      onProgramId={(next) => update({ programId: next || null })}
      loop={loop.data}
      error={
        loop.isError
          ? errorMessage(loop.error, '흐름 상태를 불러오지 못했어요')
          : null
      }
      onRetry={() => void loop.refetch()}
    />
  );
}

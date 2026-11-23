'use client';

import { useCollectionItem } from '@/entities/collection';
import { ApiError, errorMessage } from '@/shared/api';
import { CollectionItemView } from './CollectionItemView';

/** 수집 결과 상세(/collection/items/{id}): 원본 · 반영할 값, 정답 편집기, 공개 · 버리기 */
export function CollectionItemPage({ id }: { id: string }) {
  const item = useCollectionItem(id);
  const gone = item.error instanceof ApiError && item.error.status === 404;
  return (
    <CollectionItemView
      item={gone ? undefined : item.data}
      error={
        gone
          ? '이미 지웠거나 없는 결과예요'
          : item.isError
            ? errorMessage(item.error, '결과를 불러오지 못했어요')
            : null
      }
      onRetry={() => void item.refetch()}
    />
  );
}

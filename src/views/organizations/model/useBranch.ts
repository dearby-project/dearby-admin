import { useEffect, useRef } from 'react';
import { useOrganizationBranch } from '@/entities/organization';
import { errorMessage } from '@/shared/api';

/**
 * 펼친 조직의 하위 조직: 받은 쪽을 이어 붙인 목록과 불러오기 상태.
 * 더 보기로 다음 쪽을 이어 받고, 남은 수는 서버 totalCount에서 센다.
 * 더 보기가 마지막 쪽을 받거나 다시 시도가 성공해 눌렀던 줄이 사라지면 초점이 문서로 떨어지므로,
 * 그때만 새로 붙은 첫 줄의 링크(`organization-{id}`)로 옮긴다(단추가 남아 있으면 초점도 그 단추에 그대로)
 */
export function useBranch(id: string) {
  const query = useOrganizationBranch(id);
  // 더 보기 사이에 조직이 더해지거나 빠지면 쪽 경계가 밀려 같은 조직이 두 번 올 수 있어 한 번만 둔다
  const seen = new Set<string>();
  const items = (query.data?.pages.flatMap((page) => page.items) ?? []).filter(
    (item) => !seen.has(item.id) && seen.add(item.id),
  );
  const total = query.data?.pages[0]?.totalCount ?? 0;

  const focusFrom = useRef<number | null>(null);
  useEffect(() => {
    if (focusFrom.current === null) return;
    const item = items[focusFrom.current];
    if (!item) {
      if (!query.isFetching) focusFrom.current = null;
      return;
    }
    focusFrom.current = null;
    if (!document.activeElement || document.activeElement === document.body)
      document.getElementById(`organization-${item.id}`)?.focus();
  });

  const loadMore = () => {
    focusFrom.current = items.length;
    void query.fetchNextPage();
  };
  return {
    items,
    remaining: Math.max(0, total - items.length),
    loading: query.isPending,
    error: query.isError
      ? errorMessage(query.error, '하위 조직을 불러오지 못했어요')
      : null,
    // 다음 쪽을 받다 실패했으면 그 쪽을 다시 받고, 첫 쪽이면 처음부터 다시 받는다(refetch는 받은 쪽만 다시 받는다)
    retry: () => {
      if (query.isFetchNextPageError) loadMore();
      else {
        focusFrom.current = 0;
        void query.refetch();
      }
    },
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore,
  };
}

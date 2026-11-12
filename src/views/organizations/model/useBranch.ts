import { useOrganizationBranch } from '@/entities/organization';
import { errorMessage } from '@/shared/api';

/**
 * 펼친 조직의 하위 조직: 받은 쪽을 이어 붙인 목록과 불러오기 상태.
 * 더 보기로 다음 쪽을 이어 받고, 남은 수는 서버 totalCount에서 센다
 */
export function useBranch(id: string) {
  const query = useOrganizationBranch(id);
  // 더 보기 사이에 조직이 더해지거나 빠지면 쪽 경계가 밀려 같은 조직이 두 번 올 수 있어 한 번만 둔다
  const seen = new Set<string>();
  const items = (query.data?.pages.flatMap((page) => page.items) ?? []).filter(
    (item) => !seen.has(item.id) && seen.add(item.id),
  );
  const total = query.data?.pages[0]?.totalCount ?? 0;
  return {
    items,
    remaining: Math.max(0, total - items.length),
    loading: query.isPending,
    error: query.isError
      ? errorMessage(query.error, '하위 조직을 불러오지 못했어요')
      : null,
    retry: () => void query.refetch(),
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
  };
}

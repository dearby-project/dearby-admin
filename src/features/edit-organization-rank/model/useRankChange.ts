import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import { categoryTreeKey } from '@/entities/category';
import { useRefreshRanks } from '@/entities/organization-rank';
import { isStaleError } from '@/shared/api';

/**
 * 기본값 정하기 · 비우기와 조직에 붙이기 · 떼기의 공통 흐름: 성공하면 직급 쿼리를 다시 받은 뒤 토스트를 띄우고 onDone(닫기).
 * 다시 받은 뒤 닫아야 바뀐 줄의 버튼이 이미 새 모습이라 닫힐 때 초점이 올바른 곳으로 간다(restoreFocus).
 * 고르는 사이 직급을 다른 운영자가 지웠을 수 있어(400 · 404) 그때는 직급 나무도 다시 받는다
 */
export function useRankChange<Value>(
  action: (value: Value) => Promise<unknown>,
  done: string,
  onDone: () => void,
) {
  const queryClient = useQueryClient();
  const refresh = useRefreshRanks();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await refresh();
      toast(done);
      onDone();
    },
    onError: (error) => {
      if (!isStaleError(error)) return;
      void refresh();
      void queryClient.invalidateQueries({ queryKey: categoryTreeKey('rank') });
    },
  });
}

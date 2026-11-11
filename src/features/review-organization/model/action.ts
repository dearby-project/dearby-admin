import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import { MERGE_TARGETS_KEY, UNVERIFIED_KEY } from '@/entities/organization';
import { isStaleError } from '@/shared/api';

/**
 * 확인 · 합치기 · 지우기의 공통 흐름: 성공하면 미확인 목록을 다시 받은 뒤 토스트를 띄우고 onDone(닫기).
 * 다시 받은 뒤 닫아야 처리한 줄의 버튼이 이미 없어 닫힐 때 초점이 화면 제목으로 간다(restoreFocus).
 * 합칠 대상 목록은 다음에 열 때 받도록 오래된 것으로만 표시한다(열려 있는 시트가 다시 받지 않게).
 * 다른 운영자가 먼저 처리했을 수 있는 오류(400 · 404)도 목록을 다시 불러온다
 */
export function useOrganizationAction(
  action: () => Promise<unknown>,
  done: string,
  onDone: () => void,
) {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({
      queryKey: MERGE_TARGETS_KEY,
      refetchType: 'none',
    });
    return queryClient.invalidateQueries({ queryKey: UNVERIFIED_KEY });
  };
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await refresh();
      toast(done);
      onDone();
    },
    onError: (error) => {
      if (isStaleError(error)) void refresh();
    },
  });
}

import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import { useRefreshOrganizations } from '@/entities/organization';
import { ApiError, isStaleError } from '@/shared/api';

/**
 * 확인 · 합치기 · 지우기의 공통 흐름: 성공하면 조직 목록 · 상세를 다시 받은 뒤 토스트를 띄우고 onDone(닫기).
 * 다시 받은 뒤 닫아야 처리한 줄의 버튼이 이미 없어 닫힐 때 초점이 화면 제목으로 간다(restoreFocus).
 * 합친 · 지운 조직 자신의 상세(gone)는 다시 받지 않는다: 이미 없어 404가 화면에 비치지 않게 한다.
 * 다른 운영자가 먼저 처리했을 수 있는 오류(400 · 404)도 목록을 다시 불러온다
 */
export function useOrganizationAction(
  action: () => Promise<unknown>,
  done: string,
  onDone: () => void,
  gone?: string,
) {
  const refresh = useRefreshOrganizations(gone);
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await refresh();
      toast(done);
      onDone();
    },
    onError: (error) => {
      // 다른 운영자가 먼저 지운 · 합친 조직의 상세 화면이면 목록으로 돌려보낸다
      if (gone && error instanceof ApiError && error.status === 404)
        void refresh().then(onDone);
      else if (isStaleError(error)) void refresh();
    },
  });
}

import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import { useRefreshPrograms } from '@/entities/program';
import { ApiError, isStaleError } from '@/shared/api';

/**
 * 숨기기 · 숨김 풀기 · 지우기의 공통 흐름: 성공하면 프로그램 목록 · 상세를 다시 받은 뒤 토스트를 띄우고 onDone(닫기).
 * 다시 받은 뒤 닫아야 처리한 줄의 버튼이 이미 없어 닫힐 때 초점이 화면 제목으로 간다(restoreFocus).
 * 지운 프로그램 자신의 상세(gone)는 다시 받지 않는다. 다른 운영자가 먼저 지웠을 수 있는 오류(400 · 404)도 다시 불러온다
 */
export function useProgramAction(
  action: () => Promise<unknown>,
  done: string,
  onDone: () => void,
  gone?: string,
) {
  const refresh = useRefreshPrograms(gone);
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await refresh();
      toast(done);
      onDone();
    },
    onError: (error) => {
      if (gone && error instanceof ApiError && error.status === 404)
        void refresh().then(onDone);
      else if (isStaleError(error)) void refresh();
    },
  });
}

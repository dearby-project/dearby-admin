import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import { useRefreshActivities } from '@/entities/activity';
import { useRefreshPrograms } from '@/entities/program';
import { isStaleError } from '@/shared/api';

/**
 * 닫기 · 다시 열기 · 지우기의 공통 흐름: 성공하면 활동 목록과 프로그램(활동 개수)을 다시 받은 뒤 토스트를 띄우고 onDone(닫기).
 * 지운 활동 자신의 상세(gone)는 다시 받지 않는다. 다른 운영자가 먼저 지웠을 수 있는 오류(400 · 404)도 다시 불러온다
 */
export function useActivityAction(
  action: () => Promise<unknown>,
  done: string,
  onDone: () => void,
  gone?: string,
) {
  const refreshActivities = useRefreshActivities(gone);
  const refreshPrograms = useRefreshPrograms();
  const refresh = () => Promise.all([refreshActivities(), refreshPrograms()]);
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

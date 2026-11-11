import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import { ORGANIZATIONS_KEY } from '@/entities/organization';
import { staleList } from './errors';

/**
 * 확인 · 합치기 · 지우기의 공통 흐름: 성공하면 조직 목록(미확인 목록 · 합칠 대상)을 다시 불러오고 토스트를 띄운 뒤 onDone,
 * 다른 운영자가 먼저 처리했을 수 있는 오류(400 · 404)도 목록을 다시 불러온다
 */
export function useOrganizationAction<T>(
  action: (input: T) => Promise<unknown>,
  done: string,
  onDone: () => void,
) {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ORGANIZATIONS_KEY });
  return useMutation({
    mutationFn: action,
    onSuccess: () => {
      void refresh();
      toast(done);
      onDone();
    },
    onError: (error) => {
      if (staleList(error)) void refresh();
    },
  });
}

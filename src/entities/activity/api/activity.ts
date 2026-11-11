import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { Activity, ActivityInput, ActivityPage } from '../model/types';

// 서버 활동 API(docs/api/activity.md). 조회는 공개이고 쓰기 · 닫기는 ADMIN(또는 권한이 있는 사람)이다

/** 활동 쿼리 키의 뿌리 */
export const ACTIVITIES_KEY = ['activities'] as const;
/** 프로그램별 관리 목록(프로그램 id · 쪽이 뒤에 붙는다) */
export const PROGRAM_ACTIVITIES_KEY = ['activities', 'program'] as const;
/** 활동 하나 */
export const ACTIVITY_DETAIL_KEY = ['activities', 'detail'] as const;

/** 프로그램에 딸린 활동 한 쪽(최근에 만든 순, page는 0부터) */
export function useProgramActivities(
  programId: string,
  page: number,
  size: number,
) {
  return useQuery({
    queryKey: [...PROGRAM_ACTIVITIES_KEY, programId, page, size],
    queryFn: () =>
      authorizedFetch<ActivityPage>(
        `/v1/programs/${programId}/activities?page=${page}&size=${size}`,
      ),
    placeholderData: keepPreviousData,
  });
}

/** 활동 하나 */
export function useActivity(id: string | null) {
  return useQuery({
    queryKey: [...ACTIVITY_DETAIL_KEY, id],
    queryFn: () => authorizedFetch<Activity>(`/v1/activities/${id}`),
    enabled: id !== null,
  });
}

/** 만들기(201과 만든 활동) */
export const createActivity = (input: ActivityInput) =>
  authorizedFetch<Activity>('/v1/activities', { method: 'POST', body: input });

/** 고치기(전체 바꾸기: 빠진 칸은 비워진다) */
export const updateActivity = (id: string, input: ActivityInput) =>
  authorizedFetch<Activity>(`/v1/activities/${id}`, {
    method: 'PUT',
    body: input,
  });

/** 지우기. 참가 기록이 있으면 409 HAS_PARTICIPATIONS */
export const deleteActivity = (id: string) =>
  authorizedFetch<void>(`/v1/activities/${id}`, { method: 'DELETE' });

/** 모집 닫기(true) · 다시 열기(false) */
export const setActivityClosed = (id: string, closed: boolean) =>
  authorizedFetch<Activity>(`/v1/activities/${id}/closed`, {
    method: closed ? 'PUT' : 'DELETE',
  });

/**
 * 쓰기 뒤에 활동 쿼리를 다시 받는 함수. gone을 주면 그 활동의 상세는 다시 받지 않는다(지워 이미 없다).
 * 프로그램의 활동 개수도 바뀌므로 쓰는 쪽이 프로그램 쿼리도 함께 다시 받는다
 */
export function useRefreshActivities(gone?: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      queryKey: ACTIVITIES_KEY,
      predicate: ({ queryKey }) =>
        !(queryKey[1] === ACTIVITY_DETAIL_KEY[1] && queryKey[2] === gone),
    });
}

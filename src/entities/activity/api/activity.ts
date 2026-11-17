import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { ProgramHostFilter } from '@/entities/program';
import type {
  Activity,
  ActivityInput,
  ActivityPage,
  ActivitySummaryPage,
  RecruitmentStatus,
  TrackSettingsInput,
} from '../model/types';

// 서버 활동 API(docs/api/activity.md). 조회는 공개이고 쓰기 · 닫기는 ADMIN(또는 권한이 있는 사람)이다

/** 활동 쿼리 키의 뿌리 */
const ACTIVITIES_KEY = ['activities'] as const;
/** 프로그램별 관리 목록(프로그램 id · 쪽이 뒤에 붙는다) */
const PROGRAM_ACTIVITIES_KEY = ['activities', 'program'] as const;
/** 전체 목록의 쿼리 키(조건이 뒤에 붙는다) */
const ACTIVITY_LIST_KEY = ['activities', 'list'] as const;
/** 서버 이름 검색 q 상한 */
export const ACTIVITY_SEARCH_MAX = 100;

/**
 * 모든 프로그램의 활동 한 쪽(운영자용 조건, 서버 활동 API "운영자용 조건"): 숨긴 · 링크 전용 프로그램의 활동과
 * 오래전에 닫힌 활동까지 넣는다. 순서는 서버 묶음 순서(모집 중 → 예정 → 지난)다. 조건을 보내므로 ADMIN 토큰이어야 한다
 */
export function useActivities({
  page,
  size,
  q,
  status,
  programId,
  host,
  includeEnded = false,
}: {
  page: number;
  size: number;
  q: string;
  /** null이면 세 묶음 모두 */
  status: RecruitmentStatus | null;
  programId: string | null;
  /** 프로그램을 고르면 서버가 보지 않는다 */
  host: ProgramHostFilter;
  /** 지난 활동 · 지난 기수를 찾을 때: q를 활동 이름에 더해 프로그램(시리즈) 이름에서도 찾는다(서버 발견 API "끝난 활동까지 찾기") */
  includeEnded?: boolean;
}) {
  const query = q.trim().slice(0, ACTIVITY_SEARCH_MAX);
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    includeHiddenPrograms: 'true',
    includeLinkOnlyPrograms: 'true',
    includeClosed: 'true',
  });
  if (includeEnded) params.set('includeEnded', 'true');
  if (query) params.set('q', query);
  if (status) params.set('recruitmentStatus', status);
  if (programId) params.set('programId', programId);
  else if (host) params.set('programHost', host);
  return useQuery({
    queryKey: [
      ...ACTIVITY_LIST_KEY,
      page,
      size,
      query,
      status,
      programId,
      host,
      includeEnded,
    ],
    queryFn: () =>
      authorizedFetch<ActivitySummaryPage>(`/v1/activities?${params}`),
    placeholderData: keepPreviousData,
  });
}

/** 활동 하나 */
const ACTIVITY_DETAIL_KEY = ['activities', 'detail'] as const;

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

/**
 * 트랙 설정(서버 #272): 구분마다 다른 트랙의 일정 가리기, "지원할 때 고름" 항목마다 정원. 통째로 바꾸기이고 200 활동.
 * 활동 고치기(PUT)는 이 칸을 읽지 않고 그대로 둔다. 응답으로 활동 쿼리를 바꿔 둔다
 */
export function useUpdateTrackSettings(id: string) {
  const queryClient = useQueryClient();
  return async (input: TrackSettingsInput) => {
    const activity = await authorizedFetch<Activity>(
      `/v1/activities/${id}/track-settings`,
      { method: 'PUT', body: input },
    );
    queryClient.setQueryData([...ACTIVITY_DETAIL_KEY, id], activity);
    return activity;
  };
}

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

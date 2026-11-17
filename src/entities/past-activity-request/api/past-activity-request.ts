import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, errorMessage } from '@/shared/api';
import { authorizedFetch } from '@/entities/session';
import type {
  CreateActivityBody,
  PastActivityRequest,
  PastActivityRequestPage,
  PastActivityRequestStatus,
} from '../model/types';

// 서버 참가 기록 API(docs/api/participation.md) "지난 활동 추가"의 운영자 주소(ADMIN만). 요청 쓰기는 회원 쪽이라 없다

export const PAST_ACTIVITY_REQUESTS_KEY = ['past-activity-requests'] as const;

/** 목록 한 쪽의 크기(서버 최대 100) */
export const PAST_REQUESTS_PAGE_SIZE = 20;

/** 요청 한 쪽(먼저 적은 순, 대기 순). status가 null이면 모든 상태. 탈퇴한 회원의 요청은 서버가 뺀다 */
export function usePastActivityRequests(
  status: PastActivityRequestStatus | null,
  page: number,
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(PAST_REQUESTS_PAGE_SIZE),
  });
  if (status) params.set('status', status);
  return useQuery({
    queryKey: [...PAST_ACTIVITY_REQUESTS_KEY, status, page],
    queryFn: () =>
      authorizedFetch<PastActivityRequestPage>(
        `/v1/past-activity-requests?${params}`,
      ),
  });
}

/**
 * 이미 있는 활동에 잇기(`POST …/links`): 같은 활동에 대한 여러 회원의 요청을 한 번에(100개까지). 요청마다 그 회원이 "참여했어요"를 누른 것과 같다
 * (수집한 활동이면 참가 확정 + 수료 본인 기록, 호스트가 연 활동이면 호스트에게 참여 확인 요청). 하나라도 걸리면 아무것도 잇지 않는다
 */
export const linkRequests = (requestIds: string[], activityId: string) =>
  authorizedFetch<{ items: PastActivityRequest[]; totalCount: number }>(
    '/v1/past-activity-requests/links',
    { method: 'POST', body: { requestIds, activityId } },
  );

/** 새 활동을 만들어 잇기(`POST …/activities`): 활동(바깥 신청, 기간은 시작 달 1일 ~ 끝 달 말일)을 만들고 위 "잇기"와 같이 잇는다 */
export const createActivityFromRequests = (body: CreateActivityBody) =>
  authorizedFetch<{
    activity: { id: string; name: string };
    requests: PastActivityRequest[];
  }>('/v1/past-activity-requests/activities', { method: 'POST', body });

/** 반려(`PUT …/{id}/rejection`): 대기 중인 요청만. 그 회원의 개인 기록으로 남는다. 사유는 500자까지, 생략 가능 */
export const rejectRequest = (id: string, reason: string | null) =>
  authorizedFetch<PastActivityRequest>(
    `/v1/past-activity-requests/${encodeURIComponent(id)}/rejection`,
    { method: 'PUT', body: reason ? { reason } : {} },
  );

/** 요청 목록과 활동 목록을 다시 받는다(새 활동이 생기거나 참가 기록이 바뀐다) */
export function useRefreshPastRequests() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: PAST_ACTIVITY_REQUESTS_KEY }),
      queryClient.invalidateQueries({ queryKey: ['activities'] }),
    ]);
}

/** 실패 문장. 아는 코드는 우리 말로, 그 밖은 서버가 준 안내 */
export function pastRequestErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'PAST_ACTIVITY_NOT_FOUND':
        return '요청을 찾지 못했어요. 회원이 지웠을 수 있어요. 목록을 다시 불러왔어요';
      case 'PAST_ACTIVITY_LINKED':
        return '이미 활동에 이어진 요청이 있어요. 목록을 다시 불러왔어요';
      case 'PAST_ACTIVITY_DECIDED':
        return '이미 결정한 요청이에요. 목록을 다시 불러왔어요';
      case 'APPLICATION_EXISTS':
        return '그 활동에 신청이 대기 중인 회원이 있어 이을 수 없어요';
      case 'APPLICATION_REJECTED':
        return '그 활동에서 거절된 회원이 있어 이을 수 없어요';
      case 'ACTIVITY_NAME_TAKEN':
        return '같은 프로그램에 같은 이름의 활동이 있어요. 이름을 바꾸거나 그 활동에 이어 주세요';
    }
    if (error.status === 404) return '활동이나 조직을 찾지 못했어요';
  }
  return errorMessage(error, fallback);
}

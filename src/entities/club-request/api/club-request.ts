import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, errorMessage } from '@/shared/api';
import { authorizedFetch } from '@/entities/session';
import type {
  ClubDecision,
  ClubRequest,
  ClubRequestStatus,
} from '../model/types';

// 서버 소속 인증과 활동 등록 API(docs/api/affiliation.md) "동아리 등록 요청"의 운영자 주소(ADMIN만). 요청 보내기는 사용자 쪽이라 없다

export const CLUB_REQUESTS_KEY = ['club-requests'] as const;

/** 요청 목록(최근 순, 서버가 500개까지 준다. 쪽은 없다). status가 null이면 모든 상태 */
export function useClubRequests(status: ClubRequestStatus | null) {
  return useQuery({
    queryKey: [...CLUB_REQUESTS_KEY, status],
    queryFn: () =>
      authorizedFetch<{ items: ClubRequest[] }>(
        `/v1/club-requests${status ? `?status=${status}` : ''}`,
      ),
  });
}

/** 승인 · 거절. 이미 결정한 요청은 409 CLUB_REQUEST_DECIDED */
export const decideClubRequest = (id: string, decision: ClubDecision) =>
  authorizedFetch<ClubRequest>(`/v1/club-requests/${id}/decision`, {
    method: 'PUT',
    body: decision,
  });

export function useRefreshClubRequests() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: CLUB_REQUESTS_KEY });
}

export function clubRequestErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.code === 'CLUB_REQUEST_DECIDED')
      return '이미 결정한 요청이에요. 목록을 다시 불러왔어요';
    if (error.status === 404) return '요청이나 고른 동아리를 찾지 못했어요';
  }
  return errorMessage(error, fallback);
}

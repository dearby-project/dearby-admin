import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, errorMessage } from '@/shared/api';
import { authorizedFetch } from '@/entities/session';
import type { Program } from '@/entities/program';
import type { ActivitySummary } from '../model/types';

// 서버 활동 API "관련 활동"(#260)과 참가자 목록에서 공유 API의 호스트 켜기(#261).
// 둘 다 활동 본문(PUT /v1/activities/{id})과 따로 된 주소다. 보기는 공개(토큰을 붙여 부른다), 바꾸기는 운영자 또는 activity.edit

const RELATED_KEY = ['related'] as const;
const CONTACT_SHARE_KEY = ['contact-share'] as const;

/** 관련 활동: 활동 하나(회차)나 시리즈(서버의 프로그램) 하나 */
export type RelatedActivity = {
  kind: 'ACTIVITY' | 'SERIES';
  /** 시리즈. 활동을 가리키면 그 활동의 프로그램 */
  series: Program;
  /** 활동을 가리키면 그 활동, 시리즈를 가리키면 지금 회차(없으면 null) */
  activity: ActivitySummary | null;
  /** 지금은 늘 NONE(제한 없음) */
  eligibility: string;
  /** 같은 호스트(같은 프로그램 · 같은 조직 · 같은 사람)인지 */
  sameHost: boolean;
};

export type RelatedTarget = { activityId: string } | { programId: string };

/** 지금 고른 관련 활동. 없으면(204) null */
export function useRelatedActivity(activityId: string) {
  return useQuery({
    queryKey: [...RELATED_KEY, activityId],
    queryFn: async () =>
      (await authorizedFetch<RelatedActivity | undefined>(
        `/v1/activities/${activityId}/related`,
      )) ?? null,
  });
}

/** 고르기 · 바꾸기(하나만)와 끊기. 응답으로 쿼리를 바꿔 둔다 */
export function useUpdateRelatedActivity(activityId: string) {
  const queryClient = useQueryClient();
  const key = [...RELATED_KEY, activityId];
  return {
    set: async (target: RelatedTarget) => {
      const related = await authorizedFetch<RelatedActivity>(
        `/v1/activities/${activityId}/related`,
        { method: 'PUT', body: target },
      );
      queryClient.setQueryData(key, related);
      return related;
    },
    remove: async () => {
      await authorizedFetch<void>(`/v1/activities/${activityId}/related`, {
        method: 'DELETE',
      });
      queryClient.setQueryData(key, null);
    },
  };
}

export function relatedErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.status === 404)
      return '고른 활동이나 시리즈를 찾지 못했어요(지워졌거나 숨겨졌을 수 있어요)';
    if (error.code === 'ELIGIBILITY_NOT_SUPPORTED')
      return '신청 자격 제한은 아직 쓸 수 없어요';
  }
  return errorMessage(error, fallback);
}

/** 호스트의 연락처 공유 켜기. closesOn(서울 날짜)부터 목록이 닫힌다(끝을 모르면 null, 닫지 않음) */
export type ContactShare = { enabled: boolean; closesOn: string | null };

export function useContactShare(activityId: string) {
  return useQuery({
    queryKey: [...CONTACT_SHARE_KEY, activityId],
    queryFn: () =>
      authorizedFetch<ContactShare>(
        `/v1/activities/${activityId}/contact-share`,
      ),
  });
}

export function useUpdateContactShare(activityId: string) {
  const queryClient = useQueryClient();
  return async (enabled: boolean) => {
    const result = await authorizedFetch<ContactShare>(
      `/v1/activities/${activityId}/contact-share`,
      { method: 'PUT', body: { enabled } },
    );
    queryClient.setQueryData([...CONTACT_SHARE_KEY, activityId], result);
    return result;
  };
}

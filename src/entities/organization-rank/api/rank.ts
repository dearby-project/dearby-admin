import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import { RANK_KEY } from '@/entities/organization';
import type {
  OrganizationRank,
  RankDefaultKind,
  RankOverview,
} from '../model/types';

// 서버 조직 직급 API(docs/api/rank-category.md "조직에서 쓸 직급"). 개요와 쓰기는 ADMIN만 되고, 조직의 쓸 직급 조회는 공개다

const OVERVIEW_PATH = '/v1/organization-rank-categories';

// 쿼리 키 뿌리 RANK_KEY는 조직 쪽에서 정한다: 조직 쓰기 뒤 다시 받기(useRefreshOrganizations)에 같이 걸리게 조직 키 아래에 있다
export const RANK_OVERVIEW_KEY = [...RANK_KEY, 'overview'] as const;

/** 다섯 종류의 기본값과 직급을 붙인 조직 모두. enabled가 false면 받지 않는다(직급 탭이 아닐 때) */
export function useRankOverview(enabled = true) {
  return useQuery({
    queryKey: RANK_OVERVIEW_KEY,
    queryFn: () => authorizedFetch<RankOverview>(OVERVIEW_PATH),
    enabled,
  });
}

/** 조직에서 지금 쓰는 직급(출처 차례 SELF › ANCESTOR › DEFAULT). 조직을 받은 뒤에만 받는다(없는 조직이면 404가 하나 더 나지 않게) */
export function useOrganizationRank(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...RANK_KEY, id],
    queryFn: () =>
      authorizedFetch<OrganizationRank>(
        `/v1/organizations/${id}/rank-categories`,
      ),
    enabled,
  });
}

/** 종류의 기본값을 직급 노드 하나로 바꾼다(어느 깊이든) */
export const setRankDefault = (kind: RankDefaultKind, rankCategoryId: string) =>
  authorizedFetch<unknown>(`${OVERVIEW_PATH}/defaults/${kind}`, {
    method: 'PUT',
    body: { rankCategoryId },
  });

/** 종류의 기본값을 비운다(비어 있어도 204) */
export const clearRankDefault = (kind: RankDefaultKind) =>
  authorizedFetch<void>(`${OVERVIEW_PATH}/defaults/${kind}`, {
    method: 'DELETE',
  });

/** 조직에 직급 노드 하나를 붙인다(있으면 바꾼다). 그 아래 조직이 물려받는다 */
export const attachRank = (organizationId: string, rankCategoryId: string) =>
  authorizedFetch<unknown>(
    `/v1/organizations/${organizationId}/rank-categories`,
    {
      method: 'PUT',
      body: { rankCategoryId },
    },
  );

/** 조직에 붙인 직급을 뗀다(붙은 것이 없어도 204) */
export const detachRank = (organizationId: string) =>
  authorizedFetch<void>(`/v1/organizations/${organizationId}/rank-categories`, {
    method: 'DELETE',
  });

/**
 * 직급 쓰기 뒤에 직급 쿼리를 모두 다시 받는 함수(개요와 열어 본 조직마다의 쓸 직급).
 * 기본값 하나나 조직 하나를 바꿔도 아래 조직의 출처가 달라지니 조직별로 가리지 않는다
 */
export function useRefreshRanks() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: RANK_KEY });
}

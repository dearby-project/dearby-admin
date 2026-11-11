import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { OrganizationSummary } from '../model/types';
import { ORGANIZATIONS_KEY } from './organization';

/** 이름 검색 쿼리 키(검색어가 뒤에 붙는다) */
export const SEARCH_KEY = [...ORGANIZATIONS_KEY, 'search'] as const;

/** 검색 결과 줄. 상위 이름 사슬(서버 #176, 최상위부터)을 이름 앞에 붙여 그린다 */
export type OrganizationSearchItem = OrganizationSummary & {
  ancestorNames?: string[];
};

/** 서버 q 상한(조직 API "q") */
export const SEARCH_MAX = 100;

/**
 * 확인된 조직 이름 검색(GET /v1/organizations?q=, 이름이 그 글자로 시작하는 조직이 앞). 앞 20개만 받는다.
 * 검색어가 비면 부르지 않는다
 */
export function useOrganizationSearch(q: string) {
  const query = q.trim();
  return useQuery({
    queryKey: [...SEARCH_KEY, query],
    queryFn: () =>
      authorizedFetch<{
        items: OrganizationSearchItem[];
        totalCount: number;
      }>(`/v1/organizations?q=${encodeURIComponent(query)}&size=20`),
    enabled: query !== '' && query.length <= SEARCH_MAX,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

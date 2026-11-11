import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type {
  Organization,
  OrganizationPage,
  OrganizationSummary,
} from '../model/types';

// 서버 조직 API(docs/api/organization.md) 가운데 운영자의 미확인 조직 보기 · 확인 · 합치기 · 지우기.
// 미확인 목록과 쓰기는 ADMIN만 된다. 확인된 조직 목록은 공개 조회다

/** 미확인 목록 쿼리 키의 앞부분(쪽마다 뒤에 붙는다). 확인 · 합치기 · 지우기 뒤에 다시 불러온다 */
export const UNVERIFIED_KEY = ['organizations', 'unverified'] as const;
/** 합칠 대상 후보 쿼리 키 */
export const MERGE_TARGETS_KEY = ['organizations', 'merge-targets'] as const;

/** 서버 size 상한 */
const MAX_SIZE = 100;
/** 합칠 대상 고르기에서 불러오는 쪽 수 상한(서버에 이름 검색이 없어 목록을 받아 브라우저에서 거른다) */
const MAX_PAGES = 10;

const listPath = (verified: boolean, page: number, size: number) =>
  `/v1/organizations?verified=${verified}&page=${page}&size=${size}` as const;

/** 미확인 조직 한 쪽(이름 순, page는 0부터) */
export function useUnverifiedOrganizations(page: number, size: number) {
  return useQuery({
    queryKey: [...UNVERIFIED_KEY, page, size],
    queryFn: () =>
      authorizedFetch<OrganizationPage>(listPath(false, page, size)),
    placeholderData: keepPreviousData,
  });
}

/** 한 종류(확인 · 미확인)의 조직을 앞에서부터 MAX_PAGES쪽까지 모두 받는다. 더 있으면 truncated */
async function fetchAll(verified: boolean) {
  const items: OrganizationSummary[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await authorizedFetch<OrganizationPage>(
      listPath(verified, page, MAX_SIZE),
    );
    items.push(...result.items);
    if (items.length >= result.totalCount || result.items.length === 0)
      return { items, truncated: false };
  }
  return { items, truncated: true };
}

/**
 * 합칠 대상 후보: 확인된 조직과 미확인 조직 모두(서버 합치기는 대상의 확인 여부를 가리지 않는다). 시트를 열 때 부른다.
 * 쪽을 여럿 받으니 1분 동안은 다시 열어도 다시 받지 않는다
 */
export function useMergeTargets() {
  return useQuery({
    queryKey: MERGE_TARGETS_KEY,
    queryFn: async () => {
      const [verified, unverified] = await Promise.all([
        fetchAll(true),
        fetchAll(false),
      ]);
      return { verified, unverified };
    },
    staleTime: 60_000,
  });
}

/**
 * 조직 하나(GET /v1/organizations/{id}, 운영자 토큰이면 미확인 조직도). 합칠 대상을 고른 뒤 상위 조직 경로를 보이려고 부른다:
 * 확인된 조직은 이름이 겹쳐도 되고 목록 요약에는 상위 조직이 없어서다
 */
export function useOrganization(id: string | null) {
  return useQuery({
    queryKey: ['organizations', 'detail', id],
    queryFn: () => authorizedFetch<Organization>(`/v1/organizations/${id}`),
    enabled: id !== null,
  });
}

/** 확인하기(되돌리지 않는다). 이미 확인된 조직이어도 200 */
export const verifyOrganization = (id: string) =>
  authorizedFetch<unknown>(`/v1/organizations/${id}`, {
    method: 'PATCH',
    body: { verified: true },
  });

/** 미확인 조직 id를 targetId에 합치며 지운다. 그 조직을 고른 현직업은 대상의 것으로 바뀐다 */
export const mergeOrganization = (id: string, targetId: string) =>
  authorizedFetch<void>(
    `/v1/organizations/${id}?mergeInto=${encodeURIComponent(targetId)}`,
    { method: 'DELETE' },
  );

/** 지우기. 현직업으로 고른 사람이 있으면 409 HAS_CURRENT_JOBS */
export const deleteOrganization = (id: string) =>
  authorizedFetch<void>(`/v1/organizations/${id}`, { method: 'DELETE' });

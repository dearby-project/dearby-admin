import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type {
  Organization,
  OrganizationInput,
  OrganizationPage,
  OrganizationSummary,
} from '../model/types';

// 서버 조직 API(docs/api/organization.md) 가운데 운영자의 미확인 조직 보기 · 확인 · 합치기 · 지우기.
// 미확인 목록과 쓰기는 ADMIN만 된다. 확인된 조직 목록은 공개 조회다

/** 조직 쿼리 키의 뿌리 */
export const ORGANIZATIONS_KEY = ['organizations'] as const;
/** 확인된 조직 목록(쪽마다 뒤에 붙는다) */
export const LIST_KEY = ['organizations', 'list'] as const;
/** 하위 조직 목록(조직 id · 쪽이 뒤에 붙는다) */
export const CHILDREN_KEY = ['organizations', 'children'] as const;
/** 조직 하나 */
export const DETAIL_KEY = ['organizations', 'detail'] as const;
/** 상위 조직 후보(확인된 조직 전체) */
export const PARENT_CANDIDATES_KEY = ['organizations', 'parents'] as const;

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

/** 확인된 조직 한 쪽(이름 순, page는 0부터) */
export function useOrganizations(page: number, size: number) {
  return useQuery({
    queryKey: [...LIST_KEY, page, size],
    queryFn: () =>
      authorizedFetch<OrganizationPage>(listPath(true, page, size)),
    placeholderData: keepPreviousData,
  });
}

/** 바로 아래 확인된 하위 조직 한 쪽. 미확인 조직에는 없다(404)라 enabled로 막는다 */
export function useOrganizationChildren(
  id: string,
  page: number,
  size: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: [...CHILDREN_KEY, id, page, size],
    queryFn: () =>
      authorizedFetch<OrganizationPage>(
        `/v1/organizations/${id}/children?page=${page}&size=${size}`,
      ),
    placeholderData: keepPreviousData,
    enabled,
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

/** 상위 조직 후보: 확인된 조직만(서버가 미확인 조직을 상위로 고르면 400). 시트를 열 때 부른다 */
export function useParentCandidates() {
  return useQuery({
    queryKey: PARENT_CANDIDATES_KEY,
    queryFn: () => fetchAll(true),
    staleTime: 60_000,
  });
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
    queryKey: [...DETAIL_KEY, id],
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

/** 만들기(201과 만든 조직) */
export const createOrganization = (input: OrganizationInput) =>
  authorizedFetch<Organization>('/v1/organizations', {
    method: 'POST',
    body: input,
  });

/** 고치기(전체 바꾸기: 빠진 칸은 비워진다) */
export const updateOrganization = (id: string, input: OrganizationInput) =>
  authorizedFetch<Organization>(`/v1/organizations/${id}`, {
    method: 'PUT',
    body: input,
  });

/**
 * 쓰기 뒤에 조직 쿼리를 다시 받는 함수. 목록 · 하위 목록 · 미확인 목록 · 상세를 다시 받고,
 * 후보 목록(합칠 대상 · 상위 조직)은 열려 있는 시트가 다시 받지 않게 오래된 것으로만 표시한다.
 * gone을 주면 그 조직의 상세 · 하위 목록은 다시 받지 않는다(지웠거나 합쳐 이미 없다)
 */
export function useRefreshOrganizations(gone?: string) {
  const queryClient = useQueryClient();
  return () => {
    for (const queryKey of [MERGE_TARGETS_KEY, PARENT_CANDIDATES_KEY])
      void queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
    return queryClient.invalidateQueries({
      queryKey: ORGANIZATIONS_KEY,
      predicate: ({ queryKey }) =>
        queryKey[1] !== MERGE_TARGETS_KEY[1] &&
        queryKey[1] !== PARENT_CANDIDATES_KEY[1] &&
        !(
          (queryKey[1] === DETAIL_KEY[1] || queryKey[1] === CHILDREN_KEY[1]) &&
          queryKey[2] === gone
        ),
    });
  };
}

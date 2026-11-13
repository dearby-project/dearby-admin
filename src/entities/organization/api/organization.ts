import {
  keepPreviousData,
  useInfiniteQuery,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type {
  Organization,
  OrganizationFilter,
  OrganizationInput,
  OrganizationPage,
} from '../model/types';

// 서버 조직 API(docs/api/organization.md): 이름 검색(q) 목록 · 하위 조직 · 만들기 · 고치기 · 지우기와
// 운영자의 미확인 조직 보기 · 확인 · 합치기. 미확인 목록과 쓰기는 ADMIN만 된다. 확인된 조직 목록은 공개 조회다

/** 조직 쿼리 키의 뿌리 */
export const ORGANIZATIONS_KEY = ['organizations'] as const;
/** 확인된 조직 목록(검색어 · 쪽이 뒤에 붙는다) */
export const LIST_KEY = ['organizations', 'list'] as const;
/** 하위 조직 목록(조직 id · 쪽이 뒤에 붙는다) */
export const CHILDREN_KEY = ['organizations', 'children'] as const;
/** 조직 하나(상세 화면이 쓴다) */
export const DETAIL_KEY = ['organizations', 'detail'] as const;
/** 상위 조직 · 합칠 대상 고르기의 검색 결과(확인 여부 · 검색어가 뒤에 붙는다) */
export const SEARCH_KEY = ['organizations', 'search'] as const;
/**
 * 조직 직급(entities/organization-rank)의 조회. 개요와 조직마다의 쓸 직급(조직 id가 뒤에 붙는다)이다.
 * 종류 · 상위 조직이 바뀌면 출처가 바뀌므로 조직 쓰기 뒤 다시 받기에 같이 걸리게 이 키 아래에 둔다
 */
export const RANK_KEY = ['organizations', 'rank'] as const;

/** 미확인 목록 쿼리 키의 앞부분(쪽마다 뒤에 붙는다). 확인 · 합치기 · 지우기 뒤에 다시 불러온다 */
export const UNVERIFIED_KEY = ['organizations', 'unverified'] as const;

/** 선택기가 한 번에 받는 수: 더 찾으려면 이름을 더 입력한다 */
const PICK_SIZE = 20;

const listPath = (
  verified: boolean,
  q: string,
  page: number,
  size: number,
  { kind, schoolCategory, topLevel }: OrganizationFilter = {},
) => {
  const query = q.trim();
  return `/v1/organizations?verified=${verified}${
    query ? `&q=${encodeURIComponent(query)}` : ''
  }${kind ? `&kind=${kind}` : ''}${
    schoolCategory ? `&schoolCategory=${schoolCategory}` : ''
  }${topLevel ? '&topLevel=true' : ''}&page=${page}&size=${size}` as const;
};

/** 미확인 조직 한 쪽(이름 순, page는 0부터) */
export function useUnverifiedOrganizations(page: number, size: number) {
  return useQuery({
    queryKey: [...UNVERIFIED_KEY, page, size],
    queryFn: () =>
      authorizedFetch<OrganizationPage>(listPath(false, '', page, size)),
    placeholderData: keepPreviousData,
  });
}

/**
 * 확인된 조직 한 쪽(이름 순, page는 0부터). q가 있으면 이름에 든 조직만(서버 검색, 이름이 q로 시작하는 조직이 앞).
 * filter는 갈래(kind · schoolCategory)와 최상위만(topLevel) 조건이고 q와 함께 쓴다
 */
export function useOrganizations(
  q: string,
  page: number,
  size: number,
  filter: OrganizationFilter = {},
) {
  return useQuery({
    queryKey: [...LIST_KEY, q.trim(), page, size, filter],
    queryFn: () =>
      authorizedFetch<OrganizationPage>(listPath(true, q, page, size, filter)),
    // 검색 결과와 최상위 목록은 모양이 달라(나무 줄 · 평평한 줄) 서로의 자리표시로 그리지 않는다
    placeholderData: (previous, previousQuery) =>
      previousQuery && (previousQuery.queryKey[2] === '') === (q.trim() === '')
        ? previous
        : undefined,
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

/**
 * 갈래마다 조건에 맞는 조직 수(totalCount, 한 건만 받는다). 조건 순서대로 돌려주고 아직 받지 못한 칸은 undefined.
 * 쿼리 키가 목록과 같은 모양이라 쓰기 뒤 다시 받기에 같이 걸린다
 */
export function useOrganizationCounts(filters: OrganizationFilter[]) {
  return useQueries({
    queries: filters.map((filter) => ({
      queryKey: [...LIST_KEY, '', 0, 1, filter],
      queryFn: () =>
        authorizedFetch<OrganizationPage>(listPath(true, '', 0, 1, filter)),
      select: (page: OrganizationPage) => page.totalCount,
      staleTime: SIDE_STALE_MS,
    })),
    combine: (results) => results.map((result) => result.data),
  });
}

/** 나무의 가지와 갈래 개수는 창으로 돌아올 때마다 다시 받지 않는다(쓰기 뒤 다시 받기는 이 값과 상관없이 걸린다) */
const SIDE_STALE_MS = 30_000;

/** 나무 화면이 한 번에 불러오는 하위 조직 수 */
const BRANCH_SIZE = 50;

/**
 * 나무 화면에서 펼친 조직의 바로 아래 하위 조직. 쪽을 이어 붙이며(fetchNextPage) 받는다.
 * 쿼리 키 앞부분이 하위 목록과 같아 쓰기 뒤 다시 받기와 지운 조직 건너뛰기(gone)가 그대로 걸린다
 */
export function useOrganizationBranch(id: string) {
  return useInfiniteQuery({
    queryKey: [...CHILDREN_KEY, id, 'branch'],
    queryFn: ({ pageParam }) =>
      authorizedFetch<OrganizationPage>(
        `/v1/organizations/${id}/children?page=${pageParam}&size=${BRANCH_SIZE}`,
      ),
    initialPageParam: 0,
    staleTime: SIDE_STALE_MS,
    getNextPageParam: (last, pages) =>
      pages.length * BRANCH_SIZE < last.totalCount ? pages.length : undefined,
  });
}

/**
 * 상위 조직 · 합칠 대상 고르기용 서버 검색(첫 쪽만). 확인된 조직은 verified=true, 미확인 조직은 false.
 * q가 비면 서버는 검색하지 않고 이름 순 앞쪽을 준다. 시트(폼)가 열려 있는 동안 부른다
 */
export function useOrganizationSearch(q: string, verified: boolean) {
  return useQuery({
    queryKey: [...SEARCH_KEY, verified, q.trim()],
    queryFn: () =>
      authorizedFetch<OrganizationPage>(listPath(verified, q, 0, PICK_SIZE)),
    placeholderData: keepPreviousData,
  });
}

/** 조직 하나(GET /v1/organizations/{id}, 운영자 토큰이면 미확인 조직도) */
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
 * 선택기 검색 결과는 열려 있는 시트가 흔들리지 않게 오래된 것으로만 표시한다(다음에 열거나 입력하면 새로 받는다).
 * gone을 주면 그 조직의 상세 · 하위 목록 · 쓸 직급은 다시 받지 않는다(지웠거나 합쳐 이미 없다)
 */
export function useRefreshOrganizations(gone?: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({
      queryKey: SEARCH_KEY,
      refetchType: 'none',
    });
    return queryClient.invalidateQueries({
      queryKey: ORGANIZATIONS_KEY,
      predicate: ({ queryKey }) =>
        queryKey[1] !== SEARCH_KEY[1] &&
        !(
          (queryKey[1] === DETAIL_KEY[1] ||
            queryKey[1] === CHILDREN_KEY[1] ||
            queryKey[1] === RANK_KEY[1]) &&
          queryKey[2] === gone
        ),
    });
  };
}

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type {
  CandidateApproveInput,
  CandidatePage,
  CandidateStatus,
  CollectionCandidate,
  DiscoveryKeywords,
  DiscoveryOrganization,
  DiscoveryOverview,
  DiscoveryStatus,
  DiscoveryTargetPage,
} from '../model/discovery';
import { COLLECTION_KEY } from './collection';

// 수집 대상 찾기 API(docs/api/collection.md "수집 대상 찾기"). 모두 ADMIN이고 배치 쪽(/v1/collector/**)은 부르지 않는다

const DISCOVERY_KEY = [...COLLECTION_KEY, 'discovery'] as const;

/** 서버 size 상한(100) 안에서 쪽마다 보이는 수 */
export const DISCOVERY_PAGE_SIZE = 20;

/** 찾는 중일 때 상태를 다시 받는 간격(밀리초) */
const ACTIVE_MS = 4_000;
const isActive = (status: DiscoveryStatus | undefined) =>
  status === 'QUEUED' || status === 'RUNNING';

/** 현황. 찾는 조직이 있으면 몇 초마다 다시 받는다 */
export function useDiscoveryOverview() {
  return useQuery({
    queryKey: [...DISCOVERY_KEY, 'overview'],
    queryFn: () =>
      authorizedFetch<DiscoveryOverview>('/v1/collection/discovery/overview'),
    refetchInterval: (query) => {
      const counts = query.state.data?.statusCounts;
      return (counts?.QUEUED ?? 0) + (counts?.RUNNING ?? 0) > 0
        ? ACTIVE_MS
        : false;
    },
  });
}

export function useDiscoveryKeywords() {
  return useQuery({
    queryKey: [...DISCOVERY_KEY, 'keywords'],
    queryFn: () =>
      authorizedFetch<DiscoveryKeywords>('/v1/collection/discovery/keywords'),
  });
}

/** 키워드 저장(통째로 바꾸기, 1~20개). 이미 찾은 조직을 다시 찾지는 않는다 */
export const saveDiscoveryKeywords = (keywords: string[]) =>
  authorizedFetch<DiscoveryKeywords>('/v1/collection/discovery/keywords', {
    method: 'PUT',
    body: { keywords },
  });

export type DiscoveryTargetFilter = {
  status: DiscoveryStatus | null;
  excluded: boolean | null;
  q: string;
};

/** 대상 조직 한 쪽(이름 순, page는 0부터) */
export function useDiscoveryTargets(
  filter: DiscoveryTargetFilter,
  page: number,
  enabled = true,
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(DISCOVERY_PAGE_SIZE),
  });
  if (filter.status) params.set('status', filter.status);
  if (filter.excluded !== null) params.set('excluded', String(filter.excluded));
  if (filter.q.trim() !== '') params.set('q', filter.q.trim());
  return useQuery({
    queryKey: [...DISCOVERY_KEY, 'targets', params.toString()],
    queryFn: () =>
      authorizedFetch<DiscoveryTargetPage>(
        `/v1/collection/discovery/organizations?${params}`,
      ),
    placeholderData: keepPreviousData,
    enabled,
    refetchInterval: (query) =>
      query.state.data?.items.some((item) => isActive(item.status))
        ? ACTIVE_MS
        : false,
  });
}

/** 조직 하나(대상 · 최근 실행 10개 · 후보 모두). 찾는 중이면 몇 초마다 다시 받는다 */
export function useDiscoveryOrganization(id: string) {
  return useQuery({
    queryKey: [...DISCOVERY_KEY, 'organization', id],
    queryFn: () =>
      authorizedFetch<DiscoveryOrganization>(
        `/v1/collection/discovery/organizations/${id}`,
      ),
    enabled: id !== '',
    refetchInterval: (query) =>
      isActive(query.state.data?.target.status) ? ACTIVE_MS : false,
  });
}

/** 다시 찾기: 찾는 중이면 409 DISCOVERY_IN_PROGRESS, 미확인 조직이면 409 ORGANIZATION_UNVERIFIED */
export const requestDiscovery = (organizationId: string) =>
  authorizedFetch<DiscoveryOrganization['target']>(
    `/v1/collection/discovery/organizations/${organizationId}/requests`,
    { method: 'POST' },
  );

/** 제외 풀기(표시만 바꾼다). 제외가 아니면 409 NOT_EXCLUDED */
export const releaseDiscoveryExclusion = (organizationId: string) =>
  authorizedFetch<DiscoveryOrganization['target']>(
    `/v1/collection/discovery/organizations/${organizationId}/exclusion`,
    { method: 'DELETE' },
  );

/** 후보 한 쪽(최신순). organizationId · status가 null이면 거르지 않는다 */
export function useCandidates(
  filter: { organizationId: string | null; status: CandidateStatus | null },
  page: number,
  enabled = true,
) {
  const params = new URLSearchParams({
    page: String(page),
    size: String(DISCOVERY_PAGE_SIZE),
  });
  if (filter.organizationId)
    params.set('organizationId', filter.organizationId);
  if (filter.status) params.set('status', filter.status);
  return useQuery({
    queryKey: [...DISCOVERY_KEY, 'candidates', params.toString()],
    queryFn: () =>
      authorizedFetch<CandidatePage>(`/v1/collection/candidates?${params}`),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** 시리즈로 만들기: 확인 대기 후보만(아니면 409 CANDIDATE_NOT_PENDING), 같은 이름의 시리즈가 있으면 409 PROGRAM_NAME_TAKEN */
export const approveCandidate = (id: string, input: CandidateApproveInput) =>
  authorizedFetch<CollectionCandidate>(
    `/v1/collection/candidates/${id}/approve`,
    { method: 'POST', body: input },
  );

/** 버리기: 버린 후보는 다시 올라오지 않는다 */
export const dismissCandidate = (id: string) =>
  authorizedFetch<CollectionCandidate>(
    `/v1/collection/candidates/${id}/dismiss`,
    { method: 'POST' },
  );

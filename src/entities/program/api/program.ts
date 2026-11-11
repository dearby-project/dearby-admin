import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { Program, ProgramInput, ProgramPage, Tag } from '../model/types';

// 서버 프로그램 API(docs/api/program.md). 운영자용 목록 조건 · 쓰기 · 숨기기는 ADMIN이다.
// 운영자 토큰이면 한 건 조회는 숨긴 · 링크 전용 프로그램도 열린다

/** 프로그램 쿼리 키의 뿌리 */
export const PROGRAMS_KEY = ['programs'] as const;
/** 목록(쪽마다 뒤에 붙는다) */
export const PROGRAM_LIST_KEY = ['programs', 'list'] as const;
/** 프로그램 하나 */
export const PROGRAM_DETAIL_KEY = ['programs', 'detail'] as const;
/** 태그 사전 */
export const TAGS_KEY = ['tags'] as const;

/** 서버 size 상한 */
const MAX_SIZE = 100;
/** 태그 사전에서 불러오는 쪽 수 상한 */
const MAX_TAG_PAGES = 10;

/** 여는 쪽 거르기(없으면 모두) */
export type ProgramHostFilter = 'ORGANIZATION' | 'USER' | null;

/**
 * 운영자용 프로그램 한 쪽(이름 순, page는 0부터, 서버 프로그램 API "운영자용 목록"): 숨긴 · 링크 전용 · 연 사람이 탈퇴한 프로그램까지 모두.
 * q는 이름 검색(100자까지), host는 여는 쪽 거르기. 조건을 보내므로 ADMIN 토큰이어야 한다
 */
export function usePrograms({
  page,
  size,
  q,
  host,
  enabled = true,
}: {
  page: number;
  size: number;
  q: string;
  host: ProgramHostFilter;
  /** false면 받지 않는다(펼쳤을 때만 찾는 고르기) */
  enabled?: boolean;
}) {
  const query = q.trim();
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    includeHidden: 'true',
    includeLinkOnly: 'true',
  });
  if (query) params.set('q', query);
  if (host) params.set('host', host);
  return useQuery({
    queryKey: [...PROGRAM_LIST_KEY, page, size, query, host],
    queryFn: () => authorizedFetch<ProgramPage>(`/v1/programs?${params}`),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** 프로그램 하나(운영자 토큰이면 숨긴 프로그램도) */
export function useProgram(id: string) {
  return useQuery({
    queryKey: [...PROGRAM_DETAIL_KEY, id],
    queryFn: () => authorizedFetch<Program>(`/v1/programs/${id}`),
  });
}

/** 태그 사전 전체(이름 순, 1000개까지). 시트를 열 때 부르고 1분 동안은 다시 받지 않는다 */
export function useTags() {
  return useQuery({
    queryKey: TAGS_KEY,
    queryFn: async () => {
      const items: Tag[] = [];
      for (let page = 0; page < MAX_TAG_PAGES; page++) {
        const result = await authorizedFetch<{
          items: Tag[];
          totalCount: number;
        }>(`/v1/tags?page=${page}&size=${MAX_SIZE}`);
        items.push(...result.items);
        if (items.length >= result.totalCount || result.items.length === 0)
          break;
      }
      return items;
    },
    staleTime: 60_000,
  });
}

/** 만들기(201과 만든 프로그램) */
export const createProgram = (input: ProgramInput) =>
  authorizedFetch<Program>('/v1/programs', { method: 'POST', body: input });

/** 고치기(전체 바꾸기: 빠진 칸은 비워진다) */
export const updateProgram = (id: string, input: ProgramInput) =>
  authorizedFetch<Program>(`/v1/programs/${id}`, {
    method: 'PUT',
    body: input,
  });

/** 지우기. 활동이 있으면 409 HAS_ACTIVITIES */
export const deleteProgram = (id: string) =>
  authorizedFetch<void>(`/v1/programs/${id}`, { method: 'DELETE' });

/** 숨기기(true) · 숨김 풀기(false). 숨기면 공개 조회에서 빠진다 */
export const setProgramHidden = (id: string, hidden: boolean) =>
  authorizedFetch<Program>(`/v1/programs/${id}/hidden`, {
    method: hidden ? 'PUT' : 'DELETE',
  });

/**
 * 쓰기 뒤에 프로그램 쿼리를 다시 받는 함수. gone을 주면 그 프로그램의 상세는 다시 받지 않는다(지워 이미 없다)
 */
export function useRefreshPrograms(gone?: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      queryKey: PROGRAMS_KEY,
      predicate: ({ queryKey }) =>
        !(queryKey[1] === PROGRAM_DETAIL_KEY[1] && queryKey[2] === gone),
    });
}

import { useEffect, useState } from 'react';
import {
  ACTIVITY_SEARCH_MAX,
  useActivities,
  type RecruitmentStatus,
} from '@/entities/activity';
import type { ProgramHostFilter } from '@/entities/program';
import { ApiError } from '@/shared/api';
import { useProgramFilter } from './useProgramFilter';

const PAGE_SIZE = 50;

/** 거르는 프로그램(고른 것의 이름을 버튼에 보인다) */
export type PickedProgram = { id: string; name: string };

/**
 * 활동 목록 화면 흐름: 쪽(서버 묶음 순서), 이름 검색(치는 동안 0.25초 기다렸다 서버 q), 모집 상태 · 여는 쪽 · 프로그램 거르기.
 * 검색 · 거르기를 바꾸면 첫 쪽으로. 프로그램을 고르면 서버가 여는 쪽을 보지 않으므로 여는 쪽 거르기를 푼다
 */
export function useActivitiesPage() {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<RecruitmentStatus | null>(null);
  const [host, setHost] = useState<ProgramHostFilter>(null);
  const [program, setProgram] = useState<PickedProgram | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim().slice(0, ACTIVITY_SEARCH_MAX));
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const list = useActivities({
    page,
    size: PAGE_SIZE,
    q: query,
    status,
    programId: program?.id ?? null,
    host,
  });
  const total = list.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 지워서 마지막 쪽이 비면 남은 마지막 쪽을 보인다
  const shown = Math.min(page, pages - 1);
  if (list.data && shown !== page) setPage(shown);
  return {
    list,
    total,
    pages,
    page: shown,
    setPage,
    search,
    setSearch,
    /** 검색 · 거르기 중인지(빈 목록의 글이 달라진다) */
    filtering: query !== '' || status !== null || host !== null || !!program,
    status,
    setStatus: (next: RecruitmentStatus | null) => {
      setStatus(next);
      setPage(0);
    },
    host,
    setHost: (next: ProgramHostFilter) => {
      setHost(next);
      setPage(0);
    },
    program,
    setProgram: (next: PickedProgram | null) => {
      setProgram(next);
      if (next) setHost(null);
      setPage(0);
    },
    /** 고른 프로그램이 그새 지워졌다(서버 404). 화면은 거르기 풀기를 함께 보인다 */
    programGone:
      !!program && list.error instanceof ApiError && list.error.status === 404,
    picker: useProgramFilter(),
  };
}

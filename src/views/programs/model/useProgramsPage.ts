import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  usePrograms,
  type Program,
  type ProgramHostFilter,
} from '@/entities/program';

const PAGE_SIZE = 50;
/** 서버 이름 검색 q 상한 */
const SEARCH_MAX = 100;

/**
 * 프로그램 목록 화면 흐름: 쪽(서버, 이름 순), 이름 검색(치는 동안 0.25초 기다렸다 서버 q), 여는 쪽 거르기.
 * 숨긴 · 링크 전용 프로그램도 모두 보인다(운영자용 목록). 검색 · 거르기를 바꾸면 첫 쪽으로. 만들면 그 상세로 간다
 */
export function useProgramsPage() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [host, setHost] = useState<ProgramHostFilter>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim().slice(0, SEARCH_MAX));
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const list = usePrograms({ page, size: PAGE_SIZE, q: query, host });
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
    searching: query !== '',
    host,
    setHost: (next: ProgramHostFilter) => {
      setHost(next);
      setPage(0);
    },
    toDetail: (program: Program) => router.push(`/programs/${program.id}`),
  };
}

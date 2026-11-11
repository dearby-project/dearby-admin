import { useEffect, useState } from 'react';
import { usePrograms } from '@/entities/program';
import { errorMessage } from '@/shared/api';

/** 서버 이름 검색 q 상한(프로그램 API "q") */
const SEARCH_MAX = 100;

/**
 * 프로그램 거르기의 고르기 흐름: 펼침, 검색어(치는 동안 0.25초 기다렸다 서버 이름 검색).
 * 펼쳤을 때만 받고, 검색어가 비어도 이름 순 첫 20개를 보여 바로 고를 수 있게 한다(숨긴 · 링크 전용 포함)
 */
export function useProgramFilter() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const tooLong = query.trim().length > SEARCH_MAX;
  const search = usePrograms({
    page: 0,
    size: 20,
    q: debounced.length > SEARCH_MAX ? '' : debounced,
    host: null,
    enabled: open,
  });
  return {
    open,
    setOpen: (next: boolean) => {
      setOpen(next);
      if (!next) setQuery('');
    },
    query,
    setQuery,
    items: search.data?.items ?? [],
    pending: search.isFetching,
    error: tooLong
      ? `${SEARCH_MAX}자까지 찾을 수 있어요`
      : search.isError
        ? errorMessage(search.error, '프로그램을 찾지 못했어요')
        : null,
    retry: () => void search.refetch(),
  };
}

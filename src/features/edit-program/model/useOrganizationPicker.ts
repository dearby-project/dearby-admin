import { useEffect, useState } from 'react';
import { useOrganizationSearch } from '@/entities/organization';
import { errorMessage } from '@/shared/api';

/** 서버 이름 검색 q 상한(조직 API "q") */
const SEARCH_MAX = 100;

const tooLongOf = (q: string) => q.trim().length > SEARCH_MAX;

/** 여는 조직 고르기의 흐름: 검색어(치는 동안 0.25초 기다렸다 서버 이름 검색), 펼침 */
export function useOrganizationPicker() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(timer);
  }, [query]);
  // 확인된 조직만(서버가 미확인 조직을 여는 조직으로 받지 않는다). 검색어가 비면 목록을 보이지 않는다
  const search = useOrganizationSearch(
    tooLongOf(debounced) ? '' : debounced,
    true,
  );
  const tooLong = tooLongOf(query);
  return {
    open,
    setOpen,
    query,
    setQuery,
    items: debounced.trim() === '' ? [] : (search.data?.items ?? []),
    pending: debounced.trim() !== '' && search.isFetching,
    searched: debounced.trim() !== '' && search.isSuccess,
    error: tooLong
      ? `${SEARCH_MAX}자까지 찾을 수 있어요`
      : search.isError
        ? errorMessage(search.error, '조직을 찾지 못했어요')
        : null,
    retry: () => void search.refetch(),
  };
}

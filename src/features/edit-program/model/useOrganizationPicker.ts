import { useEffect, useState } from 'react';
import { SEARCH_MAX, useOrganizationSearch } from '@/entities/organization';
import { errorMessage } from '@/shared/api';

/** 여는 조직 고르기의 흐름: 검색어(치는 동안 0.25초 기다렸다 서버 이름 검색), 펼침 */
export function useOrganizationPicker() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const search = useOrganizationSearch(debounced);
  const tooLong = query.trim().length > SEARCH_MAX;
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

import { useState } from 'react';
import { useOrganizations } from '@/entities/organization';
import { useDebouncedValue } from '@/shared/lib';

const PAGE_SIZE = 50;

/**
 * 조직 목록 화면 흐름: 이름 검색(서버, 이름이 검색어로 시작하는 조직이 앞)과 쪽.
 * 입력은 잠깐 멈춘 뒤 서버에 보내고, 그때 검색어가 바뀌었으면 첫 쪽으로 돌아간다
 */
export function useOrganizationsPage() {
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('');
  const q = useDebouncedValue(filter);
  // 검색어가 실제로 바뀌면(입력을 멈춘 뒤) 첫 쪽으로 돌아간다: 입력 중에는 보던 쪽과 결과를 그대로 둔다
  const [pageQuery, setPageQuery] = useState(q);
  if (pageQuery !== q) {
    setPageQuery(q);
    setPage(0);
  }
  const list = useOrganizations(q, page, PAGE_SIZE);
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
    filter,
    setFilter,
    searching: q.trim() !== '',
  };
}

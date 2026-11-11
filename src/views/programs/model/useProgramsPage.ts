import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePrograms, type Program } from '@/entities/program';

const PAGE_SIZE = 50;

/**
 * 프로그램 목록 화면 흐름: 쪽(서버, 이름 순)과 이름 거르기. 서버에 이름 검색이 생기기 전이라(서버 #182)
 * 거르기는 받은 쪽 안에서만 한다. 만들면 그 상세로 간다
 */
export function useProgramsPage() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('');
  const list = usePrograms(page, PAGE_SIZE);
  const total = list.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 지워서 마지막 쪽이 비면 남은 마지막 쪽을 보인다
  const shown = Math.min(page, pages - 1);
  if (list.data && shown !== page) setPage(shown);

  const needle = filter.trim().toLowerCase();
  const items = (list.data?.items ?? []).filter((item) =>
    item.name.toLowerCase().includes(needle),
  );
  return {
    list,
    total,
    pages,
    page: shown,
    setPage,
    filter,
    setFilter,
    items,
    toDetail: (program: Program) => router.push(`/programs/${program.id}`),
  };
}

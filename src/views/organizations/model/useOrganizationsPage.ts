import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  useOrganizationCounts,
  useOrganizations,
} from '@/entities/organization';
import { useDebouncedValue } from '@/shared/lib';
import { CATEGORIES, type Category } from './categories';
import {
  categoryOf,
  openedOf,
  pageOf,
  withCategory,
  withOpened,
  withPage,
} from './query';

const PAGE_SIZE = 50;

/**
 * 조직 목록 화면 흐름. 갈래(전체 · 학교 · 회사 · 기관 · 동아리) · 펼친 조직 · 최상위 목록의 쪽은 주소 쿼리에 두어
 * 새로 고침 · 공유에 남긴다(`?kind=COMPANY&page=3&open=id`, model/query.ts). 주소는 `history`로 바꾸면 Next가
 * useSearchParams와 맞춘다(서버를 다시 부르지 않는다). 검색어와 검색 결과의 쪽은 화면 상태이고 갈래와 함께 쓴다.
 * 검색어가 없으면 갈래의 최상위 조직만 받아 나무로 펼치고, 있으면 최상위 조건 없이 갈래 안에서 이름으로 찾는다(평평한 목록)
 */
export function useOrganizationsPage() {
  const pathname = usePathname();
  const params = useSearchParams();
  const category = categoryOf(params);
  const opened = openedOf(params);
  const [filter, setFilter] = useState('');
  const q = useDebouncedValue(filter);
  const searching = q.trim() !== '';
  // 검색 결과의 쪽: 갈래나 검색어가 실제로 바뀌면 첫 쪽으로 돌아간다(입력 중에는 보던 쪽과 결과를 그대로 둔다)
  const [searchPage, setSearchPage] = useState(0);
  const scope = `${category.id}\n${q}`;
  const [searchScope, setSearchScope] = useState(scope);
  if (searchScope !== scope) {
    setSearchScope(scope);
    setSearchPage(0);
  }
  const page = searching ? searchPage : pageOf(params);
  const list = useOrganizations(
    q,
    page,
    PAGE_SIZE,
    searching ? category.filter : { ...category.filter, topLevel: true },
  );
  // 마디마다 최상위 조직 수(목록의 합계와 같은 조건). 검색어와 상관없이 그대로 둔다
  const counted = useOrganizationCounts(
    CATEGORIES.map((item) => ({ ...item.filter, topLevel: true })),
  );
  const total = list.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const last = pages - 1;

  // 주소는 렌더 때의 params가 아니라 지금 주소(window.location)에서 바꾼다: 빠르게 잇달아 누르면 앞 변경이 아직 params에 오지 않아 덮어쓰기 때문이다.
  // 갈래를 바꾸는 것은 이동이라 되돌아갈 수 있게 쌓고, 펼치기 · 접기 · 쪽은 쌓지 않는다
  const change = (
    next: (live: URLSearchParams) => URLSearchParams,
    mode: 'push' | 'replace',
  ) => {
    const query = next(new URLSearchParams(window.location.search)).toString();
    window.history[mode === 'push' ? 'pushState' : 'replaceState'](
      null,
      '',
      query ? `${pathname}?${query}` : pathname,
    );
  };

  // 지워서 마지막 쪽이 비면 남은 마지막 쪽을 보인다. 검색 쪽은 화면 상태라 바로, 나무 쪽은 주소라 그린 뒤에 바로잡는다
  if (searching && list.data && searchPage > last) setSearchPage(last);
  const overshot =
    !searching && list.isSuccess && !list.isPlaceholderData && page > last;
  useEffect(() => {
    if (overshot) change((live) => withPage(live, last), 'replace');
  });

  return {
    list,
    total,
    pages,
    page,
    setPage: (next: number) =>
      searching
        ? setSearchPage(next)
        : change((live) => withPage(live, next), 'replace'),
    filter,
    setFilter,
    searching,
    category,
    counts: Object.fromEntries(
      CATEGORIES.map((item, index) => [item.id, counted[index]]),
    ) as Record<string, number | undefined>,
    // 지금 갈래를 다시 누르면 기록을 쌓지 않고 펼친 나무도 그대로 둔다
    selectCategory: (next: Category) => {
      if (next.id !== category.id)
        change((live) => withCategory(live, next), 'push');
    },
    opened: new Set(opened),
    toggle: (id: string) =>
      change((live) => {
        const ids = openedOf(live);
        return withOpened(
          live,
          ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
        );
      }, 'replace'),
  };
}

import { useState } from 'react';
import {
  COLLECTION_PAGE_SIZE,
  ITEM_STATUSES,
  useCollectionItems,
  useCollectionOverview,
  useCollectionRuns,
  type ItemStatus,
} from '@/entities/collection';
import { useUrlParams } from '@/shared/lib';

export const VIEWS = ['items', 'runs', 'programs'] as const;
export type CollectionViewKind = (typeof VIEWS)[number];

/** 결과 거르기 값: 상태 하나 또는 전체. 처음은 운영자가 할 일이 있는 확인 대기 */
export type ItemFilter = ItemStatus | 'ALL';
const DEFAULT_FILTER: ItemFilter = 'PENDING';

/**
 * 수집 화면 흐름. 보기(결과 · 실행 기록 · 시리즈) · 시리즈 · 결과 상태는 주소 쿼리(view · programId · status)에 두어
 * 시리즈 상세의 링크와 새로 고침이 같은 화면을 연다. 쪽은 거르기를 바꾸면 처음으로 돌아가는 화면 상태다.
 * 보고 있는 보기의 목록만 받는다
 */
export function useCollectionPage() {
  const { params, update } = useUrlParams();
  const [page, setPage] = useState(0);
  const view: CollectionViewKind =
    VIEWS.find((v) => v === params.get('view')) ?? 'items';
  const programId = params.get('programId') ?? '';
  // 서버에 거르는 값이 없어 받은 쪽 안에서만 거른다(근거 미확인 = evidenceVerified false)
  const unverifiedOnly = params.get('evidence') === 'unverified';
  const filter: ItemFilter =
    ITEM_STATUSES.find((s) => s === params.get('status')) ??
    (params.get('status') === 'ALL' ? 'ALL' : DEFAULT_FILTER);

  const items = useCollectionItems(
    { programId: programId || null, status: filter === 'ALL' ? null : filter },
    page,
    COLLECTION_PAGE_SIZE,
    view === 'items',
  );
  const runs = useCollectionRuns(
    programId || null,
    page,
    COLLECTION_PAGE_SIZE,
    view === 'runs',
  );
  const programs = useCollectionOverview();
  const active = view === 'items' ? items : view === 'runs' ? runs : null;
  const total = active?.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / COLLECTION_PAGE_SIZE));
  // 처리해서 마지막 쪽이 비면 남은 마지막 쪽을 보인다
  const shown = Math.min(page, pages - 1);
  if (active?.data && shown !== page) setPage(shown);

  return {
    view,
    programId,
    filter,
    unverifiedOnly,
    items,
    runs,
    programs,
    total,
    pages,
    page: shown,
    setPage,
    setView: (next: CollectionViewKind) => {
      update({ view: next === 'items' ? null : next });
      setPage(0);
    },
    setProgramId: (next: string) => {
      update({ programId: next || null });
      setPage(0);
    },
    setUnverifiedOnly: (next: boolean) =>
      update({ evidence: next ? 'unverified' : null }),
    setFilter: (next: ItemFilter) => {
      update({ status: next === DEFAULT_FILTER ? null : next });
      setPage(0);
    },
  };
}

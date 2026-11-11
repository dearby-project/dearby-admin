import { useState } from 'react';
import { useInquiries } from '@/entities/inquiry';
import type { StatusFilter } from '@/shared/lib';

const PAGE_SIZE = 50;

/** 문의 화면 흐름: 처리 상태 거르기(처음은 처리 전) · 쪽. 거르기를 바꾸면 첫 쪽으로 돌아간다 */
export function useInquiriesPage() {
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [page, setPage] = useState(0);
  const list = useInquiries(status, page, PAGE_SIZE);
  const total = list.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 처리해서 마지막 쪽이 비면 남은 마지막 쪽을 보인다
  const shown = Math.min(page, pages - 1);
  if (list.data && shown !== page) setPage(shown);

  return {
    list,
    total,
    pages,
    page: shown,
    setPage,
    status,
    setStatus: (next: StatusFilter) => {
      setStatus(next);
      setPage(0);
    },
  };
}

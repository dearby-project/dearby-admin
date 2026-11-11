import { useState } from 'react';
import { REPORT_DOMAINS, useReports } from '@/entities/report';
import type { StatusFilter } from '@/shared/lib';

const PAGE_SIZE = 50;

/** 신고 화면 흐름: 도메인(탭) · 처리 상태 거르기(처음은 처리 전) · 쪽. 거르기를 바꾸면 첫 쪽으로 돌아간다 */
export function useReportsPage() {
  const [apiName, setApiName] = useState(REPORT_DOMAINS[0].apiName);
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [page, setPage] = useState(0);
  const domain =
    REPORT_DOMAINS.find((d) => d.apiName === apiName) ?? REPORT_DOMAINS[0];
  const list = useReports(domain.apiName, status, page, PAGE_SIZE);
  const total = list.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 처리해서 마지막 쪽이 비면 남은 마지막 쪽을 보인다
  const shown = Math.min(page, pages - 1);
  if (list.data && shown !== page) setPage(shown);

  return {
    list,
    domain,
    total,
    pages,
    page: shown,
    setPage,
    status,
    setStatus: (next: StatusFilter) => {
      setStatus(next);
      setPage(0);
    },
    setDomain: (next: string) => {
      setApiName(next);
      setPage(0);
    },
  };
}

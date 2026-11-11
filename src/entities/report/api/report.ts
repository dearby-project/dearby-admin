import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import {
  statusQuery,
  type ReviewedStatus,
  type StatusFilter,
} from '@/shared/lib';
import type { Report, ReportPage } from '../model/types';

// 서버 신고 API(docs/api/report.md) 가운데 운영자의 목록 보기와 처리 표시(ADMIN만)

/** 신고 쿼리 키의 뿌리 */
export const REPORTS_KEY = ['reports'] as const;

/** 한 도메인의 신고 한 쪽(최신순, page는 0부터). status가 ALL이면 모든 상태 */
export function useReports(
  domain: string,
  status: StatusFilter,
  page: number,
  size: number,
) {
  return useQuery({
    queryKey: [...REPORTS_KEY, domain, status, page, size],
    queryFn: () =>
      authorizedFetch<ReportPage>(
        `/v1/reports/${domain}?page=${page}&size=${size}${statusQuery(status)}`,
      ),
    placeholderData: keepPreviousData,
  });
}

/** 처리 표시(PENDING은 보내지 못한다). 이미 그 상태면 아무것도 바꾸지 않고 200 */
export const markReport = (
  domain: string,
  id: string,
  status: ReviewedStatus,
) =>
  authorizedFetch<Report>(`/v1/reports/${domain}/${id}`, {
    method: 'PATCH',
    body: { status },
  });

/** 처리 표시 뒤에 신고 목록을 모두 다시 받는 함수 */
export function useRefreshReports() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: REPORTS_KEY });
}

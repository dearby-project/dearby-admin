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
import type { Inquiry, InquiryPage } from '../model/types';

// 서버 문의 API(docs/api/inquiry.md) 가운데 운영자의 목록 보기와 처리 표시(ADMIN만). 보내기는 사용자 쪽이라 없다

/** 문의 쿼리 키의 뿌리 */
export const INQUIRIES_KEY = ['inquiries'] as const;

/** 문의 한 쪽(최신순, page는 0부터). status가 ALL이면 모든 상태 */
export function useInquiries(status: StatusFilter, page: number, size: number) {
  return useQuery({
    queryKey: [...INQUIRIES_KEY, status, page, size],
    queryFn: () =>
      authorizedFetch<InquiryPage>(
        `/v1/inquiries?page=${page}&size=${size}${statusQuery(status)}`,
      ),
    placeholderData: keepPreviousData,
  });
}

/** 처리 표시(PENDING은 보내지 못한다). 서버는 메일을 보내지 않는다 */
export const markInquiry = (id: string, status: ReviewedStatus) =>
  authorizedFetch<Inquiry>(`/v1/inquiries/${id}`, {
    method: 'PATCH',
    body: { status },
  });

/** 처리 표시 뒤에 문의 목록을 모두 다시 받는 함수 */
export function useRefreshInquiries() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: INQUIRIES_KEY });
}

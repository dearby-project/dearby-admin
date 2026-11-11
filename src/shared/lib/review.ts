// 신고 · 문의가 함께 쓰는 처리 상태(서버 report.md · inquiry.md). 둘 다 PENDING에서 RESOLVED · DISMISSED로 표시하고
// 처리한 것끼리는 서로 고칠 수 있지만 PENDING으로 되돌리지는 못한다

export type ReviewStatus = 'PENDING' | 'RESOLVED' | 'DISMISSED';

/** 처리 표시로 보낼 수 있는 값 */
export type ReviewedStatus = Exclude<ReviewStatus, 'PENDING'>;

/** 거르기 칸의 값: 상태 하나 또는 전체 */
export type StatusFilter = ReviewStatus | 'ALL';

export const STATUS_FILTERS: readonly { value: StatusFilter; label: string }[] =
  [
    { value: 'PENDING', label: '처리 전' },
    { value: 'RESOLVED', label: '처리함' },
    { value: 'DISMISSED', label: '기각' },
    { value: 'ALL', label: '전체' },
  ];

export const STATUS_LABEL: Record<ReviewStatus, string> = {
  PENDING: '처리 전',
  RESOLVED: '처리함',
  DISMISSED: '기각',
};

/** 목록 요청에 붙일 status 쿼리(전체면 없음) */
export const statusQuery = (status: StatusFilter) =>
  status === 'ALL' ? '' : `&status=${status}`;

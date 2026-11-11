import type { ReviewStatus } from '@/shared/lib';

/** 신고 사유(report.md) */
export type ReportReason = 'IMPERSONATION' | 'SPAM' | 'INAPPROPRIATE' | 'OTHER';

/** 목록이 주는 신고 하나. 도메인은 주소에 있어 싣지 않는다 */
export type Report = {
  id: string;
  targetId: string;
  /** 신고 시점의 표시 이름(프로필은 핸들). 지금 핸들과 다를 수 있다 */
  targetDisplayName: string;
  reporterId: string | null;
  reason: ReportReason;
  detail: string | null;
  status: ReviewStatus;
  createdAt: string;
  reviewerId: string | null;
  reviewedAt: string | null;
};

export type ReportPage = { items: Report[]; totalCount: number };

/** 신고 대상 종류. apiName은 /v1/reports/{apiName}. 서버에 도메인이 더해지면 여기에 더한다 */
export type ReportDomain = {
  apiName: string;
  label: string;
  /** 웹의 공개 주소에서 대상으로 가는 경로(표시 이름으로 만든다). 없으면 링크를 두지 않는다 */
  targetPath?: (displayName: string) => string;
};

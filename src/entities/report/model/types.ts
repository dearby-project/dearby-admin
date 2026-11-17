import type { ReviewStatus } from '@/shared/lib';

/** 신고 사유(report.md) */
export type ReportReason = 'IMPERSONATION' | 'SPAM' | 'INAPPROPRIATE' | 'OTHER';

/** 목록이 주는 신고 하나. 도메인은 주소에 있어 싣지 않는다 */
export type Report = {
  id: string;
  targetId: string;
  /** 신고 시점의 표시 이름(프로필은 핸들, 팀 초대는 "보낸 사람 핸들 · 팀 이름"). 지금 핸들과 다를 수 있다 */
  targetDisplayName: string;
  /** 신고 시점에 신고한 글의 사본(팀 초대는 그 메시지, 300자). 프로필은 null. 서버 #282 전에는 싣지 않는다 */
  targetContent?: string | null;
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
  /** 대상 칸의 머리 글(표의 열 이름) */
  targetLabel: string;
  /** 표시 이름을 링크로 걸 이름과 둘째 줄로 나눈다. 없으면 표시 이름 그대로 한 줄 */
  splitTarget?: (displayName: string) => { name: string; sub: string | null };
  /** 웹의 공개 주소에서 대상으로 가는 경로(링크로 걸 이름으로 만든다). 없으면 링크를 두지 않는다 */
  targetPath?: (name: string) => string;
  /** 신고한 글의 사본(targetContent)을 보일 때 그 위의 이름. 없으면 사본을 그리지 않는다 */
  contentLabel?: string;
};

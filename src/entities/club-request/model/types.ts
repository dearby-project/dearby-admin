export type ClubRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/**
 * 동아리 등록 요청(서버 소속 인증과 활동 등록 API "동아리 등록 요청", #264).
 * 요청한 회원은 응답에 없다. 교내 동아리면 parentOrganizationId가 대학이다
 */
export type ClubRequest = {
  id: string;
  name: string;
  description: string | null;
  /** 홈페이지나 SNS(https) */
  officialUrl: string;
  parentOrganizationId: string | null;
  status: ClubRequestStatus;
  /** 승인하면 만들거나 단 동아리 조직 */
  organizationId: string | null;
  /** 거절 사유 */
  reason: string | null;
  /** UTC ISO 8601 */
  createdAt: string;
  decidedAt: string | null;
};

/** 결정 본문: 승인은 organizationId(이미 있는 동아리)를 주거나 빼면 새로 만든다. 거절은 reason(500자) */
export type ClubDecision =
  | { approved: true; organizationId?: string }
  | { approved: false; reason?: string };

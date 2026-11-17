import type { ProgramKind } from '@/entities/program';

/** `PENDING`(운영자가 보기 전) · `LINKED`(활동에 이어짐) · `REJECTED`(반려) */
export type PastActivityRequestStatus = 'PENDING' | 'LINKED' | 'REJECTED';

/**
 * 지난 활동 등록 요청(서버 참가 기록 API "지난 활동 추가" › "등록 요청과 개인 기록"의 운영자 응답).
 * 기간은 `yyyy-MM`이고 to가 null이면 아직 하는 중이다. requester는 요청한 회원(프로필이 없으면 null)
 */
export type PastActivityRequest = {
  id: string;
  name: string;
  /** 회원이 고른 확인된 조직(지워졌으면 null). 고르지 않았으면 organizationName의 자유 글만 있다 */
  organization: { id: string; name: string } | null;
  organizationName: string | null;
  kind: ProgramKind;
  from: string;
  to: string | null;
  url: string | null;
  completed: boolean;
  status: PastActivityRequestStatus;
  activityId: string | null;
  /** 이은 활동의 요약(이어졌고 활동이 남아 있을 때) */
  activity: { id: string; name: string; programId: string } | null;
  /** 반려 사유 */
  reason: string | null;
  /** UTC ISO 8601 */
  createdAt: string;
  decidedAt: string | null;
  requester: { id: string; handle: string; name: string } | null;
};

export type PastActivityRequestPage = {
  items: PastActivityRequest[];
  totalCount: number;
};

/** 새 활동을 만들어 잇기 본문(requestIds 말고는 선택이고 비우면 첫 요청의 값) */
export type CreateActivityBody = {
  requestIds: string[];
  /** 이 프로그램(시리즈)에 활동을 더한다. 없으면 organizationId가 여는 공개 프로그램을 함께 만든다 */
  programId?: string | null;
  organizationId?: string | null;
  programName?: string | null;
  name?: string;
  kind?: ProgramKind;
  from?: string;
  to?: string | null;
  url?: string | null;
};

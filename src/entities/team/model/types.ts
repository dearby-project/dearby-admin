import type { DateRange } from '@/entities/activity';

/** 지원 방식: 개인(기본) · 팀으로만 · 개인 또는 팀 */
export type TeamApplyMode = 'INDIVIDUAL' | 'TEAM' | 'EITHER';

/** 팀 설정(GET · PUT /v1/activities/{id}/team-settings) */
export type TeamSettings = {
  applyMode: TeamApplyMode;
  /** 팀 인원의 최소 · 최대(1~50). 팀을 받거나 활동 안 팀 꾸리기를 켜면 둘 다 둔다 */
  minMembers: number | null;
  maxMembers: number | null;
  /** 활동 안 팀 꾸리기 */
  inActivity: boolean;
  /** 저장한 기간. 비운 쪽은 활동 기간의 그 끝이다 */
  formation: DateRange;
  /** 응답만: 비운 쪽을 활동 기간으로 채운 기간 */
  formationPeriod: DateRange;
  /** 응답만: 지금 그 기간인지 */
  formationOpen: boolean;
};

export type TeamSettingsInput = Pick<
  TeamSettings,
  'applyMode' | 'minMembers' | 'maxMembers' | 'inActivity' | 'formation'
>;

/** 꾸린 쪽: 지원 전에 참가자가 · 활동 안에서 참가자가 · 호스트가 */
export type TeamOrigin = 'PRE_APPLY' | 'IN_ACTIVITY' | 'HOST';

/** 꾸리는 중 · 지원함(지원 전 팀만) · 활동 중 */
export type TeamStatus = 'FORMING' | 'APPLIED' | 'ACTIVE';

/** 팀원 수가 인원 범위 밖인지(막지 않고 알린다) */
export type TeamSizeWarning = 'BELOW_MIN' | 'ABOVE_MAX';

export type TeamMember = {
  userId: string;
  handle: string;
  name: string;
  imageUrl: string | null;
  leader: boolean;
  /** ISO 8601 */
  joinedAt: string;
};

/** 팀(서버 팀 API "팀"). 기다리는 초대는 이 화면이 쓰지 않아 싣지 않았다 */
export type Team = {
  id: string;
  activityId: string;
  name: string;
  intro: string | null;
  origin: TeamOrigin;
  status: TeamStatus;
  /** 팀장. 호스트가 나눈 팀은 없을 수 있다 */
  leaderId: string | null;
  /** 수락한 팀원(들어온 순) */
  members: TeamMember[];
  minMembers: number | null;
  maxMembers: number | null;
  appliedAt: string | null;
  createdAt: string;
  sizeWarning: TeamSizeWarning | null;
};

export type TeamPage = { items: Team[]; totalCount: number };

/** 호스트가 팀 만들기 본문. 팀장은 팀원 가운데 하나이거나 없다 */
export type HostTeamInput = {
  name: string;
  intro?: string | null;
  leaderId: string | null;
  memberIds: string[];
};

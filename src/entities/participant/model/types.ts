import type { QuestionKind } from '@/entities/application-form';

/** 신청 상태(서버 참가 기록 API "앱 참여 신청"): 대기 · 승인(확정) · 거절 */
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

/** 단계에 해 둔 표시 · 발표 결과 */
export type StageOutcome = 'PASSED' | 'FAILED';

/** 결과를 알리는 방식: 바로 알림(표시가 곧 발표) · 한꺼번에 발표 */
export type ResultNotice = 'IMMEDIATE' | 'BATCH';

/** 단계 하나. 단계를 적지 않은 활동은 id · name이 null이다(단계가 하나) */
export type StageRef = { id: string | null; name: string | null };

/** 신청자의 선발 자리(서버 "선발 결과 발표") */
export type ApplicantSelection = {
  /** 대기 중일 때 지금 단계. 대기가 아니면 null */
  currentStage: StageRef | null;
  /** 지금 단계에 해 둔 발표 전 표시. 없으면 null */
  mark: StageOutcome | null;
  /** 거절됐고 단계 발표로 끝났을 때 그 단계. 바로 결정으로 거절했으면 null */
  failedStage: StageRef | null;
  /** 지금 단계가 그 사람의 마지막 단계인지(합격을 발표하면 확정). 대기가 아니면 null. #259 전 서버는 싣지 않는다 */
  lastStage?: boolean | null;
  /** 지금 단계 다음에 그 사람이 거칠 단계. 마지막 단계거나 대기가 아니면 null. #259 전 서버는 싣지 않는다 */
  nextStage?: { id: string; name: string } | null;
};

/** 신청자 목록의 한 줄(GET /v1/activities/{id}/participants) */
export type Participant = {
  userId: string;
  handle: string | null;
  name: string | null;
  imageUrl: string | null;
  approvalStatus: ApprovalStatus;
  /** ISO 8601 */
  appliedAt: string;
  decidedAt: string | null;
  /** 지금 구분 항목(지원할 때 고른 것과 호스트가 배정한 것 모두, 묶음 순서). V60 전 서버는 싣지 않는다 */
  trackIds?: string[];
  /** V60 전 서버는 싣지 않는다 */
  selection?: ApplicantSelection | null;
  /** 호스트가 수료를 표시한 시각(ISO 8601). 없으면 null. V61 전 서버는 싣지 않는다 */
  completedAt?: string | null;
  /**
   * 팀으로 지원한 묶음(서버 #275): 팀 단위 승인 · 거절 · 선발 표시를 따르는 팀. 개인 신청 · 활동 안에서 든 팀은 null이고,
   * 지원한 팀에서 신청을 둔 채 빠지면(호스트가 옮김 · 뺌, 활동 안에서 옮김) 비워진다(서버 #281)
   */
  teamId?: string | null;
  /** 지금 든 팀(지원한 팀 · 활동 안에서 꾸린 팀 · 호스트가 나눈 팀). 없으면 null. 서버 #281 전에는 싣지 않는다 */
  currentTeamId?: string | null;
  /** 회원이 "참여했어요"로 낸 참여 확인 요청인지(지난 활동 추가, 서버 #294 · #296). 확인을 기다리는 요청은 `includeConfirmationRequests=true`로 받아야 온다 */
  confirmationRequest?: boolean;
  /** 참여 확인 요청에서 수료했다고 했는지 */
  requestedCompletion?: boolean;
};

/** 트랙 하나의 지금 확정된 수와 정원(골라 담기가 아닌 구분의 항목마다, 서버 #275) */
export type TrackCount = {
  trackId: string;
  name: string;
  capacity: number | null;
  confirmedCount: number;
};

export type ParticipantPage = {
  items: Participant[];
  totalCount: number;
  /** 신청자 목록에만 있다(표시 · 수료 응답에는 없다) */
  trackCounts?: TrackCount[];
};

/** 지원서 답 하나. 글 질문은 text, 고르는 질문은 choices */
export type Answer = {
  questionId: string;
  kind: QuestionKind;
  title: string;
  text: string | null;
  choices: string[];
};

/** 신청자 한 사람(GET …/participants/{userId}): 목록의 줄에 답을 더한 것. 답은 질문 순서이고 답하지 않은 질문은 없다 */
export type ParticipantDetail = Participant & {
  trackIds: string[];
  answers: Answer[];
};

/** 방식과 단계(GET · PUT /v1/activities/{id}/selection) */
export type SelectionSettings = {
  resultNotice: ResultNotice;
  stages: { id: string; name: string }[];
};

/** 표시 하나. outcome null은 표시 지우기 */
export type SelectionMark = { userId: string; outcome: StageOutcome | null };

/** 발표 미리 보기(GET …/selection-announcement-preview): 발표와 같은 함수로 센 수. 저장 · 알림은 없다 */
export type AnnouncementPreviewResult = {
  advanced: number;
  confirmed: number;
  rejected: number;
  /** 확정되는 사람이 있고 승인된 수 + 확정되는 수가 정원을 넘는다(발표하면 409 FULL) */
  overCapacity: boolean;
  capacity: number | null;
  /** 발표 뒤 승인된 수(지금 승인된 수 + confirmed) */
  approvedAfter: number;
  /** 정원을 둔 트랙 가운데 넘는 것이 있다(발표하면 409 TRACK_FULL). 서버 #272 전에는 싣지 않는다 */
  overTrackCapacity?: boolean;
  /** 정원을 둔 트랙마다(묶음 · 항목 순서). 서버 #272 전에는 싣지 않는다 */
  tracks?: TrackSeats[];
};

/** 발표 미리 보기의 트랙 하나: 정원, 발표 뒤 확정된 수, 이번에 그 트랙으로 확정되는 사람이 있고 정원을 넘는지 */
export type TrackSeats = {
  trackId: string;
  capacity: number;
  approvedAfter: number;
  over: boolean;
};

/** 발표 결과(바뀐 사람 수) */
export type AnnouncementSummary = {
  advanced: number;
  confirmed: number;
  rejected: number;
};

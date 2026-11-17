import { ApiError, errorMessage } from '@/shared/api';
import type {
  ApprovalStatus,
  ResultNotice,
  StageOutcome,
} from '../model/types';

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  PENDING: '대기',
  APPROVED: '확정',
  REJECTED: '거절',
};

export const OUTCOME_LABELS: Record<StageOutcome, string> = {
  PASSED: '통과',
  FAILED: '탈락',
};

export const RESULT_NOTICE_LABELS: Record<ResultNotice, string> = {
  IMMEDIATE: '바로 알림',
  BATCH: '한꺼번에 발표',
};

// 서버 참가 기록 API "오류" 가운데 이 화면들이 만나는 것
const MESSAGES: Record<string, string> = {
  FULL: '확정되는 사람이 정원을 넘어 발표할 수 없어요. 통과 표시를 줄이거나 활동의 정원을 늘려 주세요',
  TRACK_FULL:
    '정원이 찬 트랙이 있어 아무것도 바꾸지 않았어요. 통과 표시를 줄이거나 활동 편집의 구분에서 트랙 정원을 확인해 주세요',
  NOT_AT_STAGE:
    '그 단계에 있지 않은 지원자가 섞여 있어 아무것도 바꾸지 않았어요. 목록을 다시 불러왔어요',
  NOT_APP_JOIN: '앱에서 신청받는 활동에만 쓸 수 있어요',
  APPLICATION_NOT_FOUND: '신청이 없거나 탈퇴한 사람이에요',
  NOT_CONFIRMED: '참가가 확정된 사람만 수료로 표시할 수 있어요',
  PROGRAM_NOT_STARTED:
    '활동 기간이 시작한 뒤에 수료로 표시할 수 있어요. 활동 기간을 확인해 주세요',
  NOT_PROGRAM: '이벤트에는 수료가 없어요. 프로그램 종류를 확인해 주세요',
  NOT_PARTICIPANT: '참가자로 남긴 기록에만 수료를 남길 수 있어요',
  DECIDE_AS_TEAM:
    '팀으로 지원한 사람은 팀 단위로 승인 · 거절해요. 신청자 목록의 팀 줄에서 결정해 주세요',
  TEAM_NOT_APPLIED: '팀으로 지원하지 않은 팀이에요. 목록을 다시 불러왔어요',
  USE_CONFIRMATION_REQUEST:
    '참여 확인 요청은 확인 · 거절로 정해요. 목록을 다시 불러왔어요',
  CONFIRMATION_REQUEST_NOT_FOUND:
    '참여 확인 요청을 찾지 못했어요. 거뒀거나 탈퇴했을 수 있어요',
  APP_JOIN_ACTIVITY:
    '앱에서 신청받는 활동의 수료는 호스트가 참가자 화면에서 표시해요',
};

/**
 * 409 TRACK_FULL은 본문의 trackName(없으면 trackId를 활동에서 찾을 수 있게 trackName 함수)으로 어느 트랙인지 함께 알린다
 */
export function participationErrorMessage(
  error: unknown,
  fallback: string,
  trackName?: (trackId: string) => string | undefined,
) {
  if (error instanceof ApiError) {
    if (error.code === 'TRACK_FULL') {
      const { trackId, trackName: name } = error.extra;
      const label =
        typeof name === 'string'
          ? name
          : typeof trackId === 'string'
            ? trackName?.(trackId)
            : undefined;
      if (label)
        return `${label} 트랙의 정원이 차 아무것도 바꾸지 않았어요. 통과 표시를 줄이거나 활동 편집의 구분에서 트랙 정원을 확인해 주세요`;
    }
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
  }
  return errorMessage(error, fallback);
}

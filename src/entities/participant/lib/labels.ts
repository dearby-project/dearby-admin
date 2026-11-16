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
  NOT_AT_STAGE:
    '그 단계에 있지 않은 지원자가 섞여 있어 아무것도 바꾸지 않았어요. 목록을 다시 불러왔어요',
  NOT_APP_JOIN: '앱에서 신청받는 활동에만 쓸 수 있어요',
  APPLICATION_NOT_FOUND: '신청이 없거나 탈퇴한 사람이에요',
};

export function participationErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
  }
  return errorMessage(error, fallback);
}

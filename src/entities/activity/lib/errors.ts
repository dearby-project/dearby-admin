import { ApiError, errorMessage } from '@/shared/api';

// 서버 활동 API "오류" 가운데 화면이 따로 풀어 쓰는 것. 그 밖의 400은 서버 안내(detail, 칸 이름이 실린다)를 그대로 보인다
const MESSAGES: Record<string, string> = {
  ACTIVITY_NAME_TAKEN: '이 프로그램에 같은 이름의 활동이 있어요',
  HAS_PARTICIPATIONS: '담은 사람이 있어 지울 수 없어요. 모집을 닫아 주세요',
  SCHEDULE_IN_USE:
    '결과를 기록한 사람이 있는 일정은 뺄 수 없어요. 제목 · 날짜만 고쳐 주세요',
  STATUS_OPTION_IN_USE:
    '고른 사람이 있는 상태는 빼거나 종류를 바꿀 수 없어요. 이름만 고쳐 주세요',
  STAGE_IN_USE:
    '결과를 정한(표시하거나 발표한) 지원자가 있는 선발 단계는 뺄 수 없어요. 이름만 고쳐 주세요',
  HAS_APPLICATIONS: '지원한 사람이 있어 참여 방식을 바꿀 수 없어요',
};

/**
 * 활동을 저장하기 전에 먼저 하는 일(한 화면 활동 추가의 새 조직 · 새 시리즈 만들기)이 막혔을 때의 오류.
 * message가 이미 사용자에게 보일 문장이다(어느 단계에서 왜 막혔는지)
 */
export class PrepareError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PrepareError';
  }
}

export function activityErrorMessage(error: unknown, fallback: string) {
  if (error instanceof PrepareError) return error.message;
  if (error instanceof ApiError) {
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
    if (error.status === 404) return '이미 지운 활동이에요';
  }
  return errorMessage(error, fallback);
}

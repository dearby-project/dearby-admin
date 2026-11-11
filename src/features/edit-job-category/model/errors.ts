import { ApiError, errorMessage } from '@/shared/api';

// 서버 직무 분류 API "오류"의 code마다 안내. 400(형식 · 없는 부모 · 순환)은 서버 안내(detail)를 그대로 보인다
const CONFLICT: Record<string, string> = {
  JOB_CATEGORY_NAME_TAKEN: '같은 부모 아래에 같은 한국어 이름이 있어요',
  HAS_CHILDREN:
    '아래 분류가 있어 지울 수 없어요. 아래 분류를 먼저 옮기거나 지워 주세요',
  JOB_CATEGORY_IN_USE: '현직업이나 희망 직무로 고른 사람이 있어 지울 수 없어요',
};

export function jobCategoryErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.code && CONFLICT[error.code]) return CONFLICT[error.code];
    if (error.status === 404)
      return '이미 지워진 분류예요. 목록을 다시 불러왔어요';
  }
  return errorMessage(error, fallback);
}

/** 나무가 바뀌었을 수 있는 오류(없는 분류 · 없는 부모 · 순환)라 목록을 다시 불러야 하는지 */
export const staleTree = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

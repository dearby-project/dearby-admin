import { ApiError, errorMessage } from '@/shared/api';

// 서버 직무 · 직급 분류 API "오류"의 code마다 안내. 400(형식 · 없는 부모 · 순환)은 서버 안내(detail)를 그대로 보인다.
// 이름 겹침은 종류마다 code가 다르고, 고른 사람이 있어 막는 409(JOB_CATEGORY_IN_USE)는 직무 API에만 있다(직급은 아직 프로필과 이어지지 않았다)
const CONFLICT: Record<string, string> = {
  JOB_CATEGORY_NAME_TAKEN: '같은 부모 아래에 같은 한국어 이름이 있어요',
  RANK_CATEGORY_NAME_TAKEN: '같은 부모 아래에 같은 한국어 이름이 있어요',
  HAS_CHILDREN:
    '아래 분류가 있어 지울 수 없어요. 아래 분류를 먼저 옮기거나 지워 주세요',
  JOB_CATEGORY_IN_USE: '현직업이나 희망 직무로 고른 사람이 있어 지울 수 없어요',
};

export function categoryErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.code && CONFLICT[error.code]) return CONFLICT[error.code];
    if (error.status === 404)
      return '이미 지워진 분류예요. 목록을 다시 불러왔어요';
  }
  return errorMessage(error, fallback);
}

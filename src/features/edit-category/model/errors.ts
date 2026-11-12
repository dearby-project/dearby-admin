import { ApiError, errorMessage } from '@/shared/api';

// 서버 직무 · 직급 분류 API "오류"의 code마다 안내. 400(형식 · 없는 부모 · 순환)은 서버 안내(detail)를 그대로 보인다.
// 이름 겹침과 고른 사람이 있어 막는 409(현직업 등)는 종류마다 code가 다르다. 직급은 현직업(RANK_CATEGORY_IN_USE)과
// 조직 · 종류 기본값에 붙은 것(RANK_CATEGORY_ATTACHED, 아래 categoryErrorMessage)으로 막힌다
const CONFLICT: Record<string, string> = {
  JOB_CATEGORY_NAME_TAKEN: '같은 부모 아래에 같은 한국어 이름이 있어요',
  RANK_CATEGORY_NAME_TAKEN: '같은 부모 아래에 같은 한국어 이름이 있어요',
  HAS_CHILDREN:
    '아래 분류가 있어 지울 수 없어요. 아래 분류를 먼저 옮기거나 지워 주세요',
  JOB_CATEGORY_IN_USE: '현직업이나 희망 직무로 고른 사람이 있어 지울 수 없어요',
  RANK_CATEGORY_IN_USE: '현직업으로 고른 사람이 있어 지울 수 없어요',
};

/**
 * attachedTo는 직급이 붙은 곳(종류 기본값 · 조직)을 적은 글이다. RANK_CATEGORY_ATTACHED일 때 까닭 아래에 보이고,
 * 모르면 null이다(개요를 아직 못 받았거나 방금 떼였다)
 */
export function categoryErrorMessage(
  error: unknown,
  fallback: string,
  attachedTo: string | null = null,
) {
  if (error instanceof ApiError) {
    if (error.code === 'RANK_CATEGORY_ATTACHED')
      return `종류 기본값이나 조직에 붙어 있어 지울 수 없어요${
        attachedTo ? `\n${attachedTo}` : ''
      }\n먼저 비우거나 떼어 주세요`;
    if (error.code && CONFLICT[error.code]) return CONFLICT[error.code];
    if (error.status === 404)
      return '이미 지워진 분류예요. 목록을 다시 불러왔어요';
  }
  return errorMessage(error, fallback);
}

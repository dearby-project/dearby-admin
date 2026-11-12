import { ApiError, errorMessage } from '@/shared/api';

// 서버 조직 직급 API 오류: 400(없는 직급 분류 · 형식)은 서버 안내(detail)를 그대로 보이고, 404는 조직이 이미 없는 경우다
export function rankLinkErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 404)
    return '이미 지워진 조직이에요. 화면을 다시 불러와 주세요';
  return errorMessage(error, fallback);
}

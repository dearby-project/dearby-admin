import { ApiError, errorMessage } from '@/shared/api';

// 서버 조직 API "오류" 가운데 미확인 조직 확인 · 합치기 · 지우기에서 나는 것.
// 400(확인된 원본 · 없는 대상 · 같은 조직)은 서버 안내(detail)를 그대로 보인다
export function organizationErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.code === 'HAS_CURRENT_JOBS')
      return '현직업으로 고른 사람이 있어 지울 수 없어요. 다른 조직으로 합쳐 주세요';
    if (error.status === 404)
      return '이미 처리된 조직이에요. 목록을 다시 불러왔어요';
  }
  return errorMessage(error, fallback);
}

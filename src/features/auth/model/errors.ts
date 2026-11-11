import { ApiError } from '@/shared/api';

/** 로그인 실패 안내 문장: 서버가 준 detail(사용자에게 보여도 되는 문장)이 있으면 그것, 없으면 기본 문장 */
export function signInErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.detail) return error.detail;
  return '로그인하지 못했어요. 다시 시도해 주세요';
}

/** 서버가 그 제공자를 꺼 두었는지(503 PROVIDER_DISABLED). 그러면 버튼을 숨긴다. */
export function isProviderDisabled(error: unknown) {
  return error instanceof ApiError && error.code === 'PROVIDER_DISABLED';
}

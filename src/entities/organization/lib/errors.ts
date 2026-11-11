import { ApiError, errorMessage } from '@/shared/api';

// 서버 조직 API "오류"와 업로드 API "오류" 가운데 화면이 따로 풀어 쓰는 것.
// 그 밖의 400(확인된 원본 · 없는 상위 조직 · 자기 하위를 상위로 고름 등)은 서버 안내(detail)를 그대로 보인다
const MESSAGES: Record<string, string> = {
  HAS_CURRENT_JOBS:
    '현직업으로 고른 사람이 있어 지울 수 없어요. 다른 조직으로 합쳐 주세요',
  HAS_CHILDREN:
    '하위 조직이 있어 지울 수 없어요. 하위 조직을 먼저 옮기거나 지워 주세요',
  HAS_PROGRAMS:
    '프로그램이 있어 지울 수 없어요. 프로그램을 다른 조직으로 옮기거나 지워 주세요',
  IDENTIFIER_TAKEN:
    '다른 조직이 이미 쓰는 식별 번호예요. 번호를 확인하거나 그 조직과 합쳐 주세요',
  STORAGE_DISABLED: '지금은 로고를 올릴 수 없어요',
  UPLOAD_RATE_LIMITED: '로고를 너무 자주 올렸어요. 잠시 뒤 다시 시도해 주세요',
  UPLOAD_NOT_FOUND: '올린 로고를 찾지 못했어요. 파일을 다시 골라 주세요',
  UPLOAD_MISMATCH: '로고 파일이 올바르지 않아요. 다른 파일로 올려 주세요',
  UPLOAD_PUT_FAILED: '로고를 올리지 못했어요. 다시 시도해 주세요',
};

export function organizationErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
    if (error.status === 404)
      return '이미 처리된 조직이에요. 목록을 다시 불러왔어요';
  }
  return errorMessage(error, fallback);
}

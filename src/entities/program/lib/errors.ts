import { ApiError, errorMessage } from '@/shared/api';

// 서버 프로그램 API "오류"와 업로드 API "오류" 가운데 화면이 따로 풀어 쓰는 것.
// 그 밖의 400(없는 조직 · 태그, 형식 등)은 서버 안내(detail)를 그대로 보인다
const MESSAGES: Record<string, string> = {
  PROGRAM_NAME_TAKEN: '이 조직에 같은 이름의 프로그램이 있어요',
  PROFILE_REQUIRED: '프로필이 없어 사용자 프로그램을 만들 수 없어요',
  HAS_ACTIVITIES:
    '활동이 있어 지울 수 없어요. 활동을 먼저 지우거나 다른 프로그램으로 옮겨 주세요',
  STORAGE_DISABLED: '지금은 이미지를 올릴 수 없어요',
  UPLOAD_RATE_LIMITED:
    '이미지를 너무 자주 올렸어요. 잠시 뒤 다시 시도해 주세요',
  UPLOAD_NOT_FOUND: '올린 이미지를 찾지 못했어요. 파일을 다시 골라 주세요',
  UPLOAD_MISMATCH: '이미지 파일이 올바르지 않아요. 다른 파일로 올려 주세요',
  UPLOAD_PUT_FAILED: '이미지를 올리지 못했어요. 다시 시도해 주세요',
};

export function programErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
    if (error.status === 404)
      return '이미 지운 프로그램이에요. 목록을 다시 불러왔어요';
    if (error.status === 502)
      return '이미지를 붙이지 못했어요. 다시 시도해 주세요';
  }
  return errorMessage(error, fallback);
}

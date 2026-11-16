import { ApiError, errorMessage } from '@/shared/api';

// 서버 챕터와 과제 API의 오류 가운데 화면이 풀어 쓰는 것. 400은 detail 끝에 칸 이름이 실린다
// ("요청 값이 올바르지 않습니다: dueAt", 본문 검사는 "dueAt.date, title"처럼 여럿)

const CODE_MESSAGES: Record<string, string> = {
  NOT_PROGRAM:
    '이벤트에는 챕터와 과제가 없어요. 프로그램 종류가 프로그램일 때만 둘 수 있어요',
  NOT_APP_JOIN:
    '바깥 신청 링크 활동에는 과제를 둘 수 없어요. 참여 방식을 앱 참여로 바꿔 저장해 주세요',
  ASSIGNMENT_NOT_FOUND:
    '이미 지운 과제예요. 다른 운영자가 먼저 지웠을 수 있어요. 목록을 다시 불러왔어요',
  NOT_PARTICIPANT:
    '이 활동의 호스트로 확인되지 않았어요. 새로 고친 뒤 다시 시도해 주세요',
};

/** 400의 칸 이름(앞 칸 이름만: dueAt.date → dueAt, chapters[0].name → chapters.name) */
export function invalidFields(error: unknown): string[] {
  if (!(error instanceof ApiError) || error.status !== 400 || !error.detail)
    return [];
  const at = error.detail.lastIndexOf(': ');
  if (at < 0) return [];
  return error.detail
    .slice(at + 2)
    .split(',')
    .map((field) => field.trim().replace(/\[\d+\]/g, ''))
    .filter(Boolean)
    .map((field) =>
      field.startsWith('chapters.') ? field : field.split('.')[0],
    );
}

/** 과제 칸마다의 400 안내(서버 "과제" 칸 규칙) */
export const ASSIGNMENT_FIELD_MESSAGES: Record<string, string> = {
  title: '제목은 비울 수 없고 한 줄 100자까지예요',
  description: '설명은 5000자까지예요',
  howToSubmit: '제출 방법은 500자까지예요',
  opensAt: '열리는 때가 올바르지 않아요',
  dueAt: '마감은 열리는 때보다 앞설 수 없어요',
  chapterId: '이 활동에 없는 챕터예요. 챕터를 다시 골라 주세요',
  trackIds:
    '참가자가 속하는 구분(지원할 때 고름 · 호스트가 배정)의 항목만 대상으로 고를 수 있어요',
  assignments: '활동 하나에 과제는 200개까지예요',
};

/** 챕터 400 안내(서버 "챕터" 규칙). 서버가 어느 챕터인지는 알려 주지 않는다 */
export const CHAPTER_FIELD_MESSAGES: Record<string, string> = {
  chapters: '챕터는 50개까지예요',
  'chapters.name': '챕터 이름은 비울 수 없고 한 줄 50자까지예요',
  'chapters.scheduleIds':
    '이 활동에 없는 일정이 있거나 한 일정을 두 챕터에 넣었어요. 활동의 일정이 바뀌었을 수 있어 다시 불러왔어요',
  'chapters.id':
    '이미 지운 챕터가 있어요. 다른 운영자가 먼저 고쳤을 수 있어 다시 불러왔어요',
};

/** 화면에 보일 문장: 풀어 쓰는 code, 아는 칸의 400, 그 밖은 서버 안내 */
export function assignmentErrorMessage(
  error: unknown,
  fallback: string,
  fields: Record<string, string> = ASSIGNMENT_FIELD_MESSAGES,
) {
  if (error instanceof ApiError) {
    const message = error.code && CODE_MESSAGES[error.code];
    if (message) return message;
    const known = invalidFields(error).flatMap((f) =>
      fields[f] ? [fields[f]] : [],
    );
    if (known.length > 0) return [...new Set(known)].join(' · ');
  }
  return errorMessage(error, fallback);
}

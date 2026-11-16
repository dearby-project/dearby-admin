/** 질문 종류(서버 참가 기록 API "지원서 질문과 답변") */
export type QuestionKind =
  'SHORT_TEXT' | 'LONG_TEXT' | 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'LINK';

/** 질문 하나. id를 빼고 보내면 새 질문, 보내면 그 질문을 고친 것 */
export type Question = {
  id?: string;
  kind: QuestionKind;
  title: string;
  description: string | null;
  required: boolean;
  /** 고르는 질문에만 2~20개. 글 질문은 빈 목록 */
  options: string[];
};

/** GET · PUT /v1/activities/{id}/questions 응답 */
export type ApplicationForm = {
  questions: Question[];
  /** 신청이 하나라도 있다: 지금 질문은 내용 그대로 남아야 하고 순서 바꾸기 · 새 질문만 된다 */
  locked: boolean;
};

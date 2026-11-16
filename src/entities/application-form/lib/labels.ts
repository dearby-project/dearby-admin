import type { QuestionKind } from '../model/types';

export const QUESTION_KINDS = [
  'SHORT_TEXT',
  'LONG_TEXT',
  'SINGLE_CHOICE',
  'MULTIPLE_CHOICE',
  'LINK',
] as const satisfies readonly QuestionKind[];

export const QUESTION_KIND_LABELS: Record<QuestionKind, string> = {
  SHORT_TEXT: '짧은 글',
  LONG_TEXT: '긴 글',
  SINGLE_CHOICE: '하나 고르기',
  MULTIPLE_CHOICE: '여러 개 고르기',
  LINK: '링크',
};

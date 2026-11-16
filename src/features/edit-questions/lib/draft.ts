import type { Question, QuestionKind } from '@/entities/application-form';

// 서버 참가 기록 API "지원서 질문과 답변"의 칸 규칙(400과 같은 것을 저장 전에 막는다)
export const LIMITS = {
  questions: 30,
  title: 200,
  description: 1000,
  optionsMin: 2,
  optionsMax: 20,
  option: 100,
};

export type DraftQuestion = {
  key: string;
  /** 받은 질문(고치기). 새 질문은 없다 */
  original?: Question;
  kind: QuestionKind;
  title: string;
  description: string;
  required: boolean;
  /** 한 줄에 하나 */
  options: string;
};

export const isChoice = (kind: QuestionKind) =>
  kind === 'SINGLE_CHOICE' || kind === 'MULTIPLE_CHOICE';

export const toDraft = (question: Question): DraftQuestion => ({
  key: question.id ?? crypto.randomUUID(),
  original: question,
  kind: question.kind,
  title: question.title,
  description: question.description ?? '',
  required: question.required,
  options: question.options.join('\n'),
});

export const newQuestion = (): DraftQuestion => ({
  key: crypto.randomUUID(),
  kind: 'SHORT_TEXT',
  title: '',
  description: '',
  required: false,
  options: '',
});

const lines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

/** 잠긴 질문(locked이고 받은 것)은 받은 값 그대로 보낸다(정리하다 바뀌면 409 QUESTIONS_LOCKED) */
export function toQuestion(draft: DraftQuestion, locked: boolean): Question {
  if (locked && draft.original) return draft.original;
  const description = draft.description.trim();
  return {
    ...(draft.original?.id && { id: draft.original.id }),
    kind: draft.kind,
    title: draft.title.trim(),
    description: description === '' ? null : description,
    required: draft.required,
    options: isChoice(draft.kind) ? lines(draft.options) : [],
  };
}

/** 질문 하나의 문제(없으면 빈 목록) */
export function questionProblems(draft: DraftQuestion): string[] {
  const problems: string[] = [];
  const title = draft.title.trim();
  if (title === '') problems.push('제목을 적어 주세요');
  else if (title.length > LIMITS.title || /[\r\n]/.test(title))
    problems.push(`제목은 한 줄 ${LIMITS.title}자까지예요`);
  if (draft.description.trim().length > LIMITS.description)
    problems.push(`설명은 ${LIMITS.description}자까지예요`);
  if (isChoice(draft.kind)) {
    const options = lines(draft.options);
    if (
      options.length < LIMITS.optionsMin ||
      options.length > LIMITS.optionsMax
    )
      problems.push(
        `선택지는 ${LIMITS.optionsMin}~${LIMITS.optionsMax}개예요(지금 ${options.length}개)`,
      );
    if (options.some((option) => option.length > LIMITS.option))
      problems.push(`선택지는 하나에 ${LIMITS.option}자까지예요`);
    const seen = new Set(options.map((o) => o.normalize('NFC').toLowerCase()));
    if (seen.size !== options.length)
      problems.push('겹치는 선택지가 있어요(대소문자 무시)');
  }
  return problems;
}

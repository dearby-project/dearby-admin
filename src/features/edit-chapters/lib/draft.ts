import type { Chapter, ChapterInput } from '@/entities/assignment';

// 챕터 편집 초안과 서버 본문 사이의 변환, 저장 전 검사(서버 "챕터" 규칙과 같은 것)

export const LIMITS = { chapters: 50, name: 50 } as const;

export type DraftChapter = {
  key: string;
  /** 받은 챕터면 그 id(빼면 서버가 지우고, 그 일정과 과제는 챕터 없이 남는다) */
  id?: string;
  name: string;
  scheduleIds: string[];
};

export const toDraft = (chapter: Chapter): DraftChapter => ({
  key: chapter.id,
  id: chapter.id,
  name: chapter.name,
  scheduleIds: chapter.scheduleIds,
});

export const newChapter = (name: string): DraftChapter => ({
  key: crypto.randomUUID(),
  name,
  scheduleIds: [],
});

/** 서버 본문. 이름은 앞뒤 공백을 지운다(서버도 지운다). 받은 챕터는 id를 싣는다 */
export const toInput = (draft: DraftChapter): ChapterInput => ({
  ...(draft.id && { id: draft.id }),
  name: draft.name.trim(),
  scheduleIds: draft.scheduleIds,
});

/** 다음 새 챕터의 이름("3주차"처럼 자리를 붙인 기본값. 호스트가 고친다) */
export const nextName = (drafts: DraftChapter[]) => `${drafts.length + 1}주차`;

/** 저장을 막는 문제(서버 400과 같은 규칙). 일정을 두 챕터에 넣는 일은 고르는 칸이 옮기므로 생기지 않는다 */
export function chapterProblems(drafts: DraftChapter[]) {
  const problems: string[] = [];
  if (drafts.length > LIMITS.chapters)
    problems.push(`챕터는 ${LIMITS.chapters}개까지예요`);
  drafts.forEach((draft, index) => {
    const name = draft.name.trim();
    if (name === '') problems.push(`${index + 1}번 챕터의 이름을 적어 주세요`);
    else if (name.length > LIMITS.name)
      problems.push(`${index + 1}번 챕터의 이름은 ${LIMITS.name}자까지예요`);
  });
  return problems;
}

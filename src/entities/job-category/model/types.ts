/** 언어마다의 이름(서버 job-category.md "이름의 언어"). 한국어는 필수, 영어는 없으면 null */
export type JobCategoryNames = { ko: string; en: string | null };

/**
 * 나무의 분류 하나(GET /v1/job-categories의 items · children).
 * name은 요청의 Accept-Language로 고른 글이라 어드민은 쓰지 않고 names를 그린다
 */
export type JobCategoryNode = {
  id: string;
  name: string;
  names: JobCategoryNames;
  position: number;
  children: JobCategoryNode[];
};

/** 만들기 · 고치기 본문(고치기는 전체 바꾸기라 늘 모두 보낸다). en은 비우면 영어 없음 */
export type JobCategoryInput = {
  parentId: string | null;
  name: { ko: string; en: string | null };
  position: number;
};

/** 나무를 펼친 한 줄: 깊이(맨 위 0)와 부모, 맨 위부터 이 분류까지의 한국어 이름 */
export type JobCategoryRow = {
  node: JobCategoryNode;
  parentId: string | null;
  depth: number;
  path: string[];
};

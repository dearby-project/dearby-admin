/** 분류 종류: 직무(job-category.md)와 직급(rank-category.md)은 같은 모양의 나무라 한 벌로 다룬다. 앞의 것이 기본이다 */
export const CATEGORY_KINDS = ['job', 'rank'] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

/** 화면에 보이는 종류 이름. 탭 · 문구에 쓴다 */
export const CATEGORY_KIND_LABEL: Record<CategoryKind, string> = {
  job: '직무',
  rank: '직급',
};

/** 언어마다의 이름(서버 job-category.md "이름의 언어"). 한국어는 필수, 영어는 없으면 null */
export type CategoryNames = { ko: string; en: string | null };

/**
 * 나무의 분류 하나(GET /v1/{job,rank}-categories의 items · children).
 * name은 요청의 Accept-Language로 고른 글이라 어드민은 쓰지 않고 names를 그린다
 */
export type CategoryNode = {
  id: string;
  name: string;
  names: CategoryNames;
  position: number;
  /** 검색용 다른 이름(한국어 · 영어 섞인 한 목록, 없으면 []) */
  aliases: string[];
  children: CategoryNode[];
};

/** 만들기 · 고치기 본문(고치기는 전체 바꾸기라 늘 모두 보낸다). en은 비우면 영어 없음 */
export type CategoryInput = {
  parentId: string | null;
  name: CategoryNames;
  position: number;
  /** 늘 보낸다: 서버 PUT은 빼면 기존 별칭을 유지하므로, 비우려면 []를 보내야 한다 */
  aliases: string[];
};

/** 나무를 펼친 한 줄: 깊이(맨 위 0)와 부모, 맨 위부터 이 분류까지의 한국어 이름 */
export type CategoryRow = {
  node: CategoryNode;
  parentId: string | null;
  depth: number;
  path: string[];
};

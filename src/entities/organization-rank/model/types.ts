import type { CategoryNode } from '@/entities/category';

/**
 * 직급을 붙이는 조직 종류(서버 rank-category.md "조직에서 쓸 직급"). 학교는 학교 갈래가 대학교인지로 둘로 갈린다.
 * 개요의 defaults도 이 순서다
 */
export const RANK_DEFAULT_KINDS = [
  'GOVERNMENT',
  'COMPANY',
  'HIGHER_EDUCATION',
  'SCHOOL',
  'CLUB',
] as const;
export type RankDefaultKind = (typeof RANK_DEFAULT_KINDS)[number];

/** 직급 분류 하나를 가리키는 값(개요의 rankCategory) 또는 조직({id, name}) */
export type RankRef = { id: string; name: string };

/** 개요(GET /v1/organization-rank-categories): 다섯 종류의 기본값(비우면 null)과 직급을 붙인 조직 모두 */
export type RankOverview = {
  defaults: { kind: RankDefaultKind; rankCategory: RankRef | null }[];
  attachments: { organization: RankRef; rankCategory: RankRef }[];
};

/** 쓸 직급의 출처: 이 조직에 붙임 · 상위 조직에 붙임 · 종류 기본값 */
export type RankSource = 'SELF' | 'ANCESTOR' | 'DEFAULT';

/**
 * 조직에서 쓸 직급(GET /v1/organizations/{id}/rank-categories). 쓸 것이 없으면 source와 rankCategory가 null이다.
 * rankCategory는 쓸 직급의 뿌리 노드와 그 아래 분류 모두라 분류 나무의 노드와 같은 모양이다
 */
export type OrganizationRank = {
  source: RankSource | null;
  /** SELF · ANCESTOR일 때 붙인 조직 */
  sourceOrganization: RankRef | null;
  rankCategory: CategoryNode | null;
};

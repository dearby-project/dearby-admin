import {
  SCHOOL_CATEGORY_LABELS,
  type OrganizationFilter,
  type OrganizationKind,
  type SchoolCategory,
} from '@/entities/organization';

/** 갈래 나무의 한 칸. depth 1은 학교 아래 갈래다. id는 주소 쿼리 값이기도 하다(전체만 'all') */
export type Category = {
  id: string;
  label: string;
  /** 좁은 화면 칩에서 쓰는 이름(학교 아래라는 들여쓰기가 없어 "기타"만으로는 무엇의 기타인지 모른다) */
  chipLabel?: string;
  filter: OrganizationFilter;
  depth: 0 | 1;
};

const SCHOOL_CATEGORIES = [
  'HIGHER_EDUCATION',
  'HIGH',
  'MIDDLE',
  'ELEMENTARY',
  'OTHER',
] as const satisfies readonly SchoolCategory[];

const kind = (id: OrganizationKind, label: string): Category => ({
  id,
  label,
  filter: { kind: id },
  depth: 0,
});

/** 갈래 나무: 전체 · 학교(대학교 · 고등학교 · 중학교 · 초등학교 · 기타) · 회사 · 기관 · 동아리 */
export const CATEGORIES: Category[] = [
  { id: 'all', label: '전체', filter: {}, depth: 0 },
  kind('SCHOOL', '학교'),
  ...SCHOOL_CATEGORIES.map((id): Category => ({
    id,
    label: SCHOOL_CATEGORY_LABELS[id],
    chipLabel: id === 'OTHER' ? '기타 학교' : undefined,
    filter: { schoolCategory: id },
    depth: 1,
  })),
  kind('COMPANY', '회사'),
  kind('GOVERNMENT', '기관'),
  kind('CLUB', '동아리'),
];

export const ALL = CATEGORIES[0];

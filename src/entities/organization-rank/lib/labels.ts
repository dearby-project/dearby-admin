import { KIND_LABELS, SCHOOL_CATEGORY_LABELS } from '@/entities/organization';
import type { RankDefaultKind } from '../model/types';

// 조직 화면이 쓰는 이름과 같게 맞춘다(조직 종류 · 학교 갈래)
export const RANK_DEFAULT_KIND_LABEL: Record<RankDefaultKind, string> = {
  GOVERNMENT: KIND_LABELS.GOVERNMENT,
  COMPANY: KIND_LABELS.COMPANY,
  HIGHER_EDUCATION: SCHOOL_CATEGORY_LABELS.HIGHER_EDUCATION,
  SCHOOL: KIND_LABELS.SCHOOL,
  CLUB: KIND_LABELS.CLUB,
};

/** 학교 둘은 어느 조직까지 묶이는지 덧붙인다(서버 "조직에서 쓸 직급" 표) */
export const RANK_DEFAULT_KIND_NOTE: Partial<Record<RankDefaultKind, string>> =
  {
    HIGHER_EDUCATION: '전문대학 · 대학원 · 단과대학 · 학과 포함',
    SCHOOL: '초 · 중 · 고 · 특수 · 기타 학교',
  };

import { categoryPath, type CategoryRow } from '@/entities/category';
import { RANK_DEFAULT_KIND_LABEL } from './labels';
import type { RankOverview, RankRef } from '../model/types';

/** 직급과 그 이름 경로("회사 › 사원"). 같은 이름이 갈래마다 있어 경로로 가른다 */
export type RankWithPath = { id: string; path: string };

/** 개요를 화면에 그릴 줄로: 직급 이름은 서버가 Accept-Language로 고른 글이라 나무에서 한국어 경로를 찾아 쓴다 */
export function rankOverviewRows(
  overview: RankOverview,
  rows: CategoryRow[] | undefined,
) {
  const withPath = (ref: RankRef): RankWithPath => ({
    id: ref.id,
    path: categoryPath(rows, ref.id, ref.name),
  });
  return {
    defaults: overview.defaults.map(({ kind, rankCategory }) => ({
      kind,
      rank: rankCategory && withPath(rankCategory),
    })),
    // 서버는 붙인 조직의 순서를 정하지 않아(계약) 이름 순으로 늘 같은 자리에 그린다
    attachments: overview.attachments
      .map(({ organization, rankCategory }) => ({
        organization,
        rank: withPath(rankCategory),
      }))
      .sort(
        (a, b) =>
          a.organization.name.localeCompare(b.organization.name, 'ko') ||
          a.organization.id.localeCompare(b.organization.id),
      ),
  };
}

// 안내 글에 이름을 몇 개까지 적을지
const PLACES_SHOWN = 3;

/**
 * 직급 하나가 붙은 곳(종류 기본값 · 조직)을 안내 글로. 직급을 지우다 409 RANK_CATEGORY_ATTACHED를 받았을 때 보인다.
 * 붙은 곳을 개요에서 못 찾으면(방금 떼였거나 아직 못 받음) null
 */
export function rankPlacesText(overview: RankOverview | undefined, id: string) {
  if (!overview) return null;
  const kinds = overview.defaults
    .filter(({ rankCategory }) => rankCategory?.id === id)
    .map(({ kind }) => RANK_DEFAULT_KIND_LABEL[kind]);
  const names = overview.attachments
    .filter(({ rankCategory }) => rankCategory.id === id)
    .map(({ organization }) => organization.name);
  const lines = [
    kinds.length > 0 && `기본값: ${kinds.join(' · ')}`,
    names.length > 0 &&
      `조직: ${names.slice(0, PLACES_SHOWN).join(' · ')}${
        names.length > PLACES_SHOWN
          ? ` 외 ${names.length - PLACES_SHOWN}곳`
          : ''
      }`,
  ].filter(Boolean);
  return lines.length > 0 ? lines.join('\n') : null;
}

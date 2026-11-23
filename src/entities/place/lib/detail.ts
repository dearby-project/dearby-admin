import type { PlaceDetails } from '../model/types';

/** 상세주소 한 칸의 최대 글자 수(장소 이름은 100자까지라 건물 이름 뒤에 붙일 만큼만) */
export const PLACE_DETAIL_MAX = 40;
/** 장소 이름 최대 글자 수(서버 "장소") */
const PLACE_NAME_MAX = 100;

const compact = (text: string) => text.replace(/\s+/g, '').toLowerCase();

/** 적은 낱말이 모두 들어 있는 층 · 호 후보("302" → "3층 302호", "102동 1203" → "102동 12층 1203호"). 비어 있으면 모두 */
export function matchUnits(units: PlaceDetails['units'], text: string) {
  const words = text.split(/\s+/).map(compact).filter(Boolean);
  if (words.length === 0) return units;
  return units.filter((u) => {
    const label = compact(u.label);
    return words.every((word) => label.includes(word));
  });
}

/**
 * 상세주소를 장소 이름 뒤에 붙인 새 이름. 앞서 붙인 상세주소(previous)가 끝에 있으면 떼고 바꾼다(두 번 붙지 않게).
 * 이름이 비면 건물 이름(fallback) 뒤에 붙인다. 예: ("카카오 판교 아지트", null, "3층 302호") → "카카오 판교 아지트 3층 302호"
 */
export function withDetail(
  name: string,
  previous: string | null,
  detail: string,
  fallback: string | null,
) {
  let base = name.trim();
  if (previous) {
    if (base === previous) base = '';
    else if (base.endsWith(` ${previous}`))
      base = base.slice(0, -previous.length - 1).trimEnd();
  }
  if (base === '') base = fallback?.trim() ?? '';
  return [base, detail.trim()]
    .filter(Boolean)
    .join(' ')
    .slice(0, PLACE_NAME_MAX);
}

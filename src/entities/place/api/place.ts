import { useQuery } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { PlaceItem, PlaceSearchResult } from '../model/types';

// 서버 장소 검색 API(GET /v1/places/search · /v1/places/reverse, 로그인 필요).
// 주소 검색은 서버가 행정안전부 도로명주소 API(없으면 OSM Nominatim)로 부른다: 화면은 서버만 부른다

export const PLACE_SEARCH_MIN = 2;
export const PLACE_SEARCH_MAX = 80;

const SEARCH_KEY = ['places', 'search'] as const;

export const searchPlaces = (q: string, size = 7) =>
  authorizedFetch<PlaceSearchResult>(
    `/v1/places/search?${new URLSearchParams({ q, size: String(size) })}`,
  );

/** 지도에서 찍은 점의 주소. 모르면 null */
export async function reversePlace(lat: number, lng: number) {
  const { item } = await authorizedFetch<{ item: PlaceItem | null }>(
    `/v1/places/reverse?${new URLSearchParams({ lat: String(lat), lng: String(lng) })}`,
  );
  return item;
}

/** 검색어(앞뒤 공백 뺀 2자 이상)가 되면 찾는다. 같은 검색어는 1분 동안 다시 부르지 않는다(사용자당 분당 30회 제한) */
export function usePlaceSearch(q: string) {
  const enabled = q.length >= PLACE_SEARCH_MIN && q.length <= PLACE_SEARCH_MAX;
  return useQuery({
    queryKey: [...SEARCH_KEY, q],
    queryFn: () => searchPlaces(q),
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}

import { useQuery } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type {
  PlaceDetails,
  PlaceFeatures,
  PlaceItem,
  PlaceSearchResult,
} from '../model/types';

// 서버 장소 검색 API(GET /v1/places/search · /reverse · /details · /features, 로그인 필요).
// 주소 검색은 서버가 행정안전부 도로명주소 API(없으면 OSM Nominatim)로 부른다: 화면은 서버만 부른다

export const PLACE_SEARCH_MIN = 2;
export const PLACE_SEARCH_MAX = 80;

const PLACE_KEY = ['places'] as const;

/** autocomplete면 입력이 멈출 때마다 부르는 자동완성(서버는 도로명주소만 부르고 Nominatim으로 넘어가지 않는다) */
export const searchPlaces = (
  q: string,
  {
    size = 7,
    autocomplete = false,
  }: { size?: number; autocomplete?: boolean } = {},
) =>
  authorizedFetch<PlaceSearchResult>(
    `/v1/places/search?${new URLSearchParams({ q, size: String(size), autocomplete: String(autocomplete) })}`,
  );

/** 지도에서 찍은 점의 주소. 모르면 null */
export async function reversePlace(lat: number, lng: number) {
  const { item } = await authorizedFetch<{ item: PlaceItem | null }>(
    `/v1/places/reverse?${new URLSearchParams({ lat: String(lat), lng: String(lng) })}`,
  );
  return item;
}

/**
 * 검색어(앞뒤 공백 뺀 2자 이상)가 되면 찾는다. 결과는 검색어별로 들고 있어 늦게 온 이전 검색어의 응답이 지금 결과를 덮지 않는다.
 * 같은 검색어는 1분 동안 다시 부르지 않는다(사용자당 분당 120회 제한, 서버도 같은 질의를 10분 캐시한다)
 */
export function usePlaceSearch(
  q: string,
  { autocomplete = false }: { autocomplete?: boolean } = {},
) {
  const enabled = q.length >= PLACE_SEARCH_MIN && q.length <= PLACE_SEARCH_MAX;
  return useQuery({
    queryKey: [...PLACE_KEY, 'search', autocomplete ? 'auto' : 'full', q],
    queryFn: () => searchPlaces(q, { autocomplete }),
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}

/**
 * 이 서버에서 자동완성 · 상세주소를 쓸 수 있는지(키가 있는지). 한 번만 부른다.
 * 모르는 동안이나 실패하면 둘 다 없는 것으로 본다(Enter 검색 · 직접 적기는 늘 된다)
 */
export function usePlaceFeatures(): PlaceFeatures {
  const { data } = useQuery({
    queryKey: [...PLACE_KEY, 'features'],
    queryFn: () => authorizedFetch<PlaceFeatures>('/v1/places/features'),
    staleTime: Infinity,
    retry: false,
  });
  return data ?? { autocomplete: false, details: false };
}

/** 고른 건물의 상세주소 후보. dong이 null이면 동 목록(동이 하나 이하면 층 · 호까지), 있으면 그 동의 층 · 호 */
export function usePlaceDetails(
  buildingId: string | null,
  dong: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...PLACE_KEY, 'details', buildingId, dong],
    queryFn: () =>
      authorizedFetch<PlaceDetails>(
        `/v1/places/details?${new URLSearchParams({
          buildingId: buildingId ?? '',
          ...(dong !== null && { dong }),
        })}`,
      ),
    enabled: enabled && buildingId !== null,
    staleTime: 10 * 60_000,
    retry: false,
  });
}

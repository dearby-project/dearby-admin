/** 서버 장소 검색 · 역지오코딩의 결과 하나(서버 "장소 검색"). 좌표를 못 찾은 결과는 lat · lng가 둘 다 null이다 */
export type PlaceItem = {
  /** 건물 이름(없으면 null) */
  name: string | null;
  /** 도로명 주소(OSM이 출처면 한국식 순서로 맞춘 주소) */
  address: string;
  /** 지번 주소(없으면 null) */
  jibunAddress: string | null;
  /** 목록 행용 짧은 꼴("서울 관악구", "경기 성남시"), 모르면 null */
  short: string | null;
  /** 시 · 도 코드, 모르면 null */
  regionCode: string | null;
  lat: number | null;
  lng: number | null;
  /** 상세주소(동 · 층 · 호)를 물을 건물 번호. 도로명주소 결과이고 서버에 상세주소 키가 있을 때만(옛 서버 · 역지오코딩은 없음) */
  buildingId?: string | null;
};

/** 검색 응답. source가 OSM이면 결과 아래에 출처(ODbL)를 적는다 */
export type PlaceSearchResult = {
  items: PlaceItem[];
  source: 'JUSO' | 'OSM';
};

/** 서버가 쓸 수 있는 것: 자동완성(아니면 Enter 검색만), 상세주소 후보(아니면 직접 적는 칸만) */
export type PlaceFeatures = { autocomplete: boolean; details: boolean };

/** 상세주소 후보(GET /v1/places/details). dongs는 동이 둘 이상일 때만, units는 층 · 호(label을 장소 이름 뒤에 붙인다) */
export type PlaceDetails = {
  dongs: { name: string; label: string }[];
  units: {
    dong: string | null;
    floor: string | null;
    ho: string | null;
    label: string;
  }[];
  truncated: boolean;
};

/**
 * 장소 고르기 부품이 알리는 바뀜: 핀(lat · lng, 지우면 둘 다 null)과, 검색에서 골랐거나 역지오코딩으로 알아낸 장소.
 * name은 상세주소를 붙였을 때의 새 장소 이름이다(쓰는 쪽은 이름 칸을 이것으로 바꾼다)
 */
export type PlaceChange = {
  lat: number | null;
  lng: number | null;
  item?: PlaceItem;
  name?: string;
};

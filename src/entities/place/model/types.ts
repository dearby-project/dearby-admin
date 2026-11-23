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
};

/** 검색 응답. source가 OSM이면 결과 아래에 출처(ODbL)를 적는다 */
export type PlaceSearchResult = {
  items: PlaceItem[];
  source: 'JUSO' | 'OSM';
};

/** 장소 고르기 부품이 알리는 바뀜: 핀(lat · lng, 지우면 둘 다 null)과, 검색에서 골랐거나 역지오코딩으로 알아낸 장소 */
export type PlaceChange = {
  lat: number | null;
  lng: number | null;
  item?: PlaceItem;
};

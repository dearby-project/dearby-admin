// 서버 시간표 API(docs/api/timetable.md)의 모양. 쓰는 칸만 적는다

/** 기본 보기: 격자 · 목록. 정하지 않았으면 서버가 LIST를 준다 */
export type TimetableView = 'GRID' | 'LIST';

/** 일반 항목 · 쉬는 시간(제목과 시각만 남는다) */
export type TimetableItemKind = 'ITEM' | 'BREAK';

/** 전체 시간의 시작 날짜에서 며칠째(0부터, 0~30)의 몇 시(HH:mm) */
export type DayTime = { day: number; time: string };

/** 항목의 장소(짧은 꼴은 없다). 응답에는 short · regionCode가 더 실리지만 요청에서는 읽지 않는다 */
export type TimetablePlace = {
  name: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
};

/** 발표자: 이름만 필수. 회원과 잇지 않고 글자로만 적는다 */
export type Speaker = {
  name: string;
  affiliation: string | null;
  bio: string | null;
  imageUrl: string | null;
};

export type TimetablePart = {
  title: string;
  description: string | null;
  speakers: Speaker[];
};

/** 요청의 항목. id가 있으면 그 항목을 고치고(담은 기록이 남는다) 없으면 새로 만든다 */
export type TimetableItemInput = {
  id?: string;
  /** null이면 활동의 전체 시간(활동 기간)에 딸린다 */
  scheduleId: string | null;
  kind: TimetableItemKind;
  title: string;
  description: string | null;
  start: DayTime;
  end: DayTime;
  place: TimetablePlace | null;
  onlineUrl: string | null;
  /** 대상 구분 항목. 비우면 공통 항목 */
  trackIds: string[];
  tags: string[];
  label: string | null;
  audience: string | null;
  speakers: Speaker[];
  parts: TimetablePart[];
  sourceUrl: string | null;
};

/** 응답의 항목: 요청 칸에 응답 전용 칸이 더해진다(scheduleId는 섹션에 있다) */
export type TimetableItem = Omit<TimetableItemInput, 'id' | 'scheduleId'> & {
  id: string;
  /** 골라 담는 항목인지(일반 항목이고 대상에 골라 담기 구분의 항목이 있다) */
  pickable: boolean;
  online: boolean;
};

/** 날짜와 시각(응답의 섹션 범위). 모르면 null */
type SectionMoment = { date: string; time: string | null } | null;

export type TimetableSection = {
  /** null이면 활동의 전체 시간 */
  scheduleId: string | null;
  title: string | null;
  from: SectionMoment;
  to: SectionMoment;
  items: TimetableItem[];
};

/** 시간표("전체" 보기). 항목이 없는 일정은 섹션이 없다 */
export type Timetable = {
  activityId: string;
  view: TimetableView;
  tags: string[];
  sections: TimetableSection[];
};

/** PUT 본문(전체 바꾸기: 본문에 없는 항목은 지워지고 그 항목을 담은 기록도 지워진다) */
export type TimetableInput = {
  view: TimetableView;
  items: TimetableItemInput[];
};

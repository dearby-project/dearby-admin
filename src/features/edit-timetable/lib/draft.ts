import type { Activity, DateTime, TrackGroupMode } from '@/entities/activity';
import type {
  Speaker,
  Timetable,
  TimetableInput,
  TimetableItem,
  TimetableItemInput,
  TimetableItemKind,
  TimetablePlace,
  TimetableView,
} from '@/entities/timetable';

// 시간표 편집 초안과 서버 본문 사이의 변환, 저장 전 검사(서버 시간표 API "규칙"과 같은 것).
// 폼은 입력 그대로(빈 글자 · 쉼표로 나눈 태그)를 들고, 저장할 때만 서버 모양으로 바꾼다.
// 항목은 화면용 key를 따로 두고 서버 id는 그대로 들고 다닌다(빼면 새 항목이 되고 옛 항목을 담은 기록이 지워진다)

/** 활동의 전체 시간(활동 기간)에 바로 딸린 섹션의 key. 일정 섹션은 일정 id가 key다 */
export const ACTIVITY_SECTION = 'activity';

/** 서버 한도(시간표 API "항목") */
export const LIMITS = {
  items: 500,
  title: 100,
  description: 2000,
  day: 30,
  tags: 5,
  tag: 20,
  label: 30,
  audience: 200,
  speakers: 10,
  speakerName: 50,
  speakerText: 200,
  parts: 10,
  url: 500,
} as const;

/** 전체 시간 하나: 활동 전체이거나 일정 하나 */
export type TimetableSectionInfo = {
  key: string;
  scheduleId: string | null;
  /** "활동 전체", "면접", "서울 · 정규 세션" */
  title: string;
  /** 어디에 딸린 일정인지(기본 일정 · 항목 · 일정그룹) */
  owner: string | null;
  from: DateTime | null;
  to: DateTime | null;
  /** 날짜 대신 글자 날짜인 일정("12월 중") */
  dateLabel: string | null;
  /** 반복 일정이면 첫 회차로 보인다 */
  repeats: boolean;
};

export type DraftDayTime = { day: number; time: string };

export type DraftSpeaker = {
  key: string;
  name: string;
  affiliation: string;
  bio: string;
  imageUrl: string;
};

export type DraftPart = {
  key: string;
  title: string;
  description: string;
  speakers: DraftSpeaker[];
};

export type DraftItem = {
  key: string;
  id?: string;
  /** 딸린 섹션의 key(ACTIVITY_SECTION이나 일정 id) */
  section: string;
  kind: TimetableItemKind;
  title: string;
  description: string;
  start: DraftDayTime;
  end: DraftDayTime;
  place: { name: string; address: string; lat: string; lng: string };
  /** 켜면 접속 링크를 받는다(서버는 링크가 있으면 온라인이다) */
  online: boolean;
  onlineUrl: string;
  trackIds: string[];
  /** 쉼표로 나눈다 */
  tags: string;
  label: string;
  audience: string;
  speakers: DraftSpeaker[];
  parts: DraftPart[];
  sourceUrl: string;
};

export type TimetableDraft = { view: TimetableView; items: DraftItem[] };

export const newKey = () => crypto.randomUUID();

/** 활동의 일정마다 섹션 정보(기본 일정 → 구분 항목의 일정 → 일정그룹의 일정). id가 없는 일정은 없다(저장된 일정만) */
function scheduleSections(activity: Activity): TimetableSectionInfo[] {
  const tracks = new Map(
    activity.trackGroups.flatMap((group) =>
      group.tracks.flatMap((track) =>
        track.id ? [[track.id, track.name] as const] : [],
      ),
    ),
  );
  const one = (
    schedule: Activity['schedules'][number],
    owner: string | null,
  ): TimetableSectionInfo[] =>
    schedule.id
      ? [
          {
            key: schedule.id,
            scheduleId: schedule.id,
            title: schedule.title,
            owner,
            from: schedule.from,
            to: schedule.to,
            dateLabel: schedule.dateLabel,
            repeats: schedule.repeat !== null && schedule.repeat !== undefined,
          },
        ]
      : [];
  return [
    ...activity.schedules.flatMap((s) => one(s, null)),
    ...activity.trackGroups.flatMap((group) =>
      group.tracks.flatMap((track) =>
        track.overrides.schedules.flatMap((s) =>
          one(s, `${group.name} · ${track.name}`),
        ),
      ),
    ),
    ...(activity.scheduleGroups ?? []).flatMap((group) =>
      group.schedules.flatMap((s) =>
        one(
          s,
          `일정그룹 · ${group.trackIds.map((id) => tracks.get(id) ?? '지운 항목').join(' + ')}`,
        ),
      ),
    ),
  ];
}

/**
 * 섹션 순서: 활동 전체가 먼저, 이어서 받은 시간표의 섹션 순서(서버 순서), 그다음 항목이 없는 일정(활동의 일정 순서).
 * 저장 본문도 이 순서라, 고치지 않고 저장하면 받은 것과 같은 순서로 간다
 */
export function sectionsOf(
  activity: Activity,
  timetable: Timetable,
): TimetableSectionInfo[] {
  const schedules = scheduleSections(activity);
  const byId = new Map(schedules.map((s) => [s.key, s]));
  const head: TimetableSectionInfo = {
    key: ACTIVITY_SECTION,
    scheduleId: null,
    title: '활동 전체',
    owner: null,
    from: activity.period.from,
    to: activity.period.to,
    dateLabel: null,
    repeats: false,
  };
  const received = timetable.sections.flatMap((section) =>
    section.scheduleId
      ? [
          byId.get(section.scheduleId) ?? {
            // 활동 응답에 없는 일정(그 사이 바뀜): 시간표 응답의 것으로 보인다
            key: section.scheduleId,
            scheduleId: section.scheduleId,
            title: section.title ?? '일정',
            owner: null,
            from: section.from,
            to: section.to,
            dateLabel: null,
            repeats: false,
          },
        ]
      : [],
  );
  const seen = new Set(received.map((s) => s.key));
  return [head, ...received, ...schedules.filter((s) => !seen.has(s.key))];
}

const str = (value: string | null | undefined) => value ?? '';

const fromSpeaker = (speaker: Speaker): DraftSpeaker => ({
  key: newKey(),
  name: speaker.name,
  affiliation: str(speaker.affiliation),
  bio: str(speaker.bio),
  imageUrl: str(speaker.imageUrl),
});

function fromItem(item: TimetableItem, section: string): DraftItem {
  return {
    key: item.id,
    id: item.id,
    section,
    kind: item.kind,
    title: item.title,
    description: str(item.description),
    start: { day: item.start.day, time: item.start.time },
    end: { day: item.end.day, time: item.end.time },
    place: {
      name: str(item.place?.name),
      address: str(item.place?.address),
      lat: item.place?.lat?.toString() ?? '',
      lng: item.place?.lng?.toString() ?? '',
    },
    online: item.online || Boolean(item.onlineUrl),
    onlineUrl: str(item.onlineUrl),
    trackIds: [...item.trackIds],
    tags: item.tags.join(', '),
    label: str(item.label),
    audience: str(item.audience),
    speakers: item.speakers.map(fromSpeaker),
    parts: item.parts.map((part) => ({
      key: newKey(),
      title: part.title,
      description: str(part.description),
      speakers: part.speakers.map(fromSpeaker),
    })),
    sourceUrl: str(item.sourceUrl),
  };
}

/** 받은 시간표를 초안으로(섹션 순서, 섹션 안은 서버 순서: 시작 순, 같으면 보낸 순서) */
export function toDraft(timetable: Timetable): TimetableDraft {
  return {
    view: timetable.view,
    items: timetable.sections.flatMap((section) =>
      section.items.map((item) =>
        fromItem(item, section.scheduleId ?? ACTIVITY_SECTION),
      ),
    ),
  };
}

export const emptySpeaker = (): DraftSpeaker => ({
  key: newKey(),
  name: '',
  affiliation: '',
  bio: '',
  imageUrl: '',
});

export const emptyPart = (): DraftPart => ({
  key: newKey(),
  title: '',
  description: '',
  speakers: [],
});

/** 분으로 센 시각(며칠째 포함). 시각이 비면 null */
export function minutesOf(value: DraftDayTime) {
  const match = /^(\d{2}):(\d{2})$/.exec(value.time);
  if (!match) return null;
  return value.day * 1440 + Number(match[1]) * 60 + Number(match[2]);
}

/** 분을 며칠째의 몇 시로(서버 한도 30일째 23:59를 넘지 않게) */
const fromMinutes = (minutes: number): DraftDayTime => {
  const clamped = Math.min(Math.max(minutes, 0), LIMITS.day * 1440 + 1439);
  const rest = clamped % 1440;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    day: Math.floor(clamped / 1440),
    time: `${pad(Math.floor(rest / 60))}:${pad(rest % 60)}`,
  };
};

/**
 * 섹션 끝에 더할 새 항목: 그 섹션의 마지막 항목이 끝나는 때에 시작해 한 시간(쉬는 시간은 그대로 한 시간).
 * 항목이 없으면 그 전체 시간의 시작 시각(모르면 10:00)부터
 */
export function newItem(
  section: TimetableSectionInfo,
  items: DraftItem[],
  kind: TimetableItemKind,
): DraftItem {
  const last = items.filter((i) => i.section === section.key).at(-1);
  const lastEnd = last && minutesOf(last.end);
  const firstStart =
    minutesOf({ day: 0, time: section.from?.time ?? '' }) ?? 10 * 60;
  const start = lastEnd ?? firstStart;
  return {
    key: newKey(),
    section: section.key,
    kind,
    title: kind === 'BREAK' ? '쉬는 시간' : '',
    description: '',
    start: fromMinutes(start),
    end: fromMinutes(start + 60),
    place: { name: '', address: '', lat: '', lng: '' },
    online: false,
    onlineUrl: '',
    trackIds: [],
    tags: '',
    label: '',
    audience: '',
    speakers: [],
    parts: [],
    sourceUrl: '',
  };
}

/** 복제: id를 빼 새 항목으로(담은 기록은 옮겨 가지 않는다) */
export function duplicateItem(item: DraftItem): DraftItem {
  const copy = structuredClone(item);
  return {
    ...copy,
    key: newKey(),
    id: undefined,
    speakers: copy.speakers.map((s) => ({ ...s, key: newKey() })),
    parts: copy.parts.map((p) => ({
      ...p,
      key: newKey(),
      speakers: p.speakers.map((s) => ({ ...s, key: newKey() })),
    })),
  };
}

/** 쉼표로 나눈 태그를 목록으로(앞뒤 공백을 지우고 빈 것은 버린다) */
export const parseTags = (text: string) =>
  text
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag !== '');

const text = (value: string) => (value.trim() === '' ? null : value.trim());
/** 여러 줄 글: 비었을 때만 null, 그 밖은 그대로(줄바꿈 · 들여쓰기를 지키려고) */
const longText = (value: string) => (value.trim() === '' ? null : value);

const toSpeaker = (speaker: DraftSpeaker): Speaker => ({
  name: speaker.name.trim(),
  affiliation: text(speaker.affiliation),
  bio: text(speaker.bio),
  imageUrl: text(speaker.imageUrl),
});

function toPlace(place: DraftItem['place']): TimetablePlace | null {
  const value = {
    name: text(place.name),
    address: text(place.address),
    lat: place.lat.trim() === '' ? null : Number(place.lat.trim()),
    lng: place.lng.trim() === '' ? null : Number(place.lng.trim()),
  };
  return Object.values(value).every((v) => v === null) ? null : value;
}

/** 항목 하나를 본문으로. 쉬는 시간은 제목과 시각만 보낸다(서버가 다른 칸을 버린다. 초안에는 남아 되돌리면 다시 간다) */
function toItemInput(
  item: DraftItem,
  scheduleId: string | null,
): TimetableItemInput {
  const plain = item.kind === 'ITEM';
  return {
    ...(item.id && { id: item.id }),
    scheduleId,
    kind: item.kind,
    title: item.title.trim(),
    description: plain ? longText(item.description) : null,
    start: { day: item.start.day, time: item.start.time },
    end: { day: item.end.day, time: item.end.time },
    place: plain ? toPlace(item.place) : null,
    onlineUrl: plain && item.online ? text(item.onlineUrl) : null,
    trackIds: plain ? item.trackIds : [],
    tags: plain ? parseTags(item.tags) : [],
    label: plain ? text(item.label) : null,
    audience: plain ? text(item.audience) : null,
    speakers: plain ? item.speakers.map(toSpeaker) : [],
    parts: plain
      ? item.parts.map((part) => ({
          title: part.title.trim(),
          description: longText(part.description),
          speakers: part.speakers.map(toSpeaker),
        }))
      : [],
    sourceUrl: plain ? text(item.sourceUrl) : null,
  };
}

/** 초안을 본문으로: 섹션 순서대로, 섹션 안은 초안 순서. keys는 본문 자리마다의 항목 key(서버 400의 items[n]을 찾는다) */
export function toInput(
  draft: TimetableDraft,
  sections: TimetableSectionInfo[],
): { input: TimetableInput; keys: string[] } {
  const ordered = sections.flatMap((section) =>
    draft.items
      .filter((item) => item.section === section.key)
      .map((item) => ({ item, scheduleId: section.scheduleId })),
  );
  return {
    input: {
      view: draft.view,
      items: ordered.map(({ item, scheduleId }) =>
        toItemInput(item, scheduleId),
      ),
    },
    keys: ordered.map(({ item }) => item.key),
  };
}

/** 구분 항목 하나의 정보(대상 고르기 · 요약에 쓴다) */
export type TrackInfo = {
  id: string;
  name: string;
  groupName: string;
  mode: TrackGroupMode;
};

/** 저장된(id가 있는) 구분 항목. 묶음 순서, 묶음 안에서는 항목 순서 */
export const tracksOf = (activity: Activity): TrackInfo[] =>
  activity.trackGroups.flatMap((group) =>
    group.tracks.flatMap((track) =>
      track.id
        ? [
            {
              id: track.id,
              name: track.name,
              groupName: group.name,
              mode: group.mode ?? 'APPLY',
            },
          ]
        : [],
    ),
  );

/** 골라 담는 항목인지(서버 pickable과 같은 규칙): 일반 항목이고 대상에 골라 담기 구분의 항목이 있다 */
export const isPickable = (item: DraftItem, tracks: TrackInfo[]) =>
  item.kind === 'ITEM' &&
  item.trackIds.some(
    (id) => tracks.find((track) => track.id === id)?.mode === 'PICK',
  );

const DAY_MS = 86_400_000;
/** 두 날짜(yyyy-MM-dd) 사이의 날 수 */
export const daysBetween = (from: string, to: string) =>
  Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS,
  );

/** 섹션 시작 날짜에서 day만큼 지난 날짜(yyyy-MM-dd). 시작 날짜를 모르면 null */
export function dateOf(section: TimetableSectionInfo, day: number) {
  if (!section.from) return null;
  return new Date(Date.parse(`${section.from.date}T00:00:00Z`) + day * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** 섹션 안에서 고를 수 있는 날 수(전체 시간의 날 수, 모르면 서버 한도 31일) */
export function dayCountOf(section: TimetableSectionInfo) {
  if (!section.from || !section.to) return LIMITS.day + 1;
  const days = daysBetween(section.from.date, section.to.date) + 1;
  return Math.min(Math.max(days, 1), LIMITS.day + 1);
}

/**
 * 전체 시간을 분으로(섹션 시작 날짜 0시가 0). 시작과 끝을 모두 알 때만(서버도 그때만 본다).
 * 시각을 모르면 시작 날짜 00:00부터 끝 날짜의 자정까지다
 */
function windowOf(section: TimetableSectionInfo) {
  if (!section.from || !section.to) return null;
  const start = minutesOf({ day: 0, time: section.from.time ?? '00:00' }) ?? 0;
  const days = daysBetween(section.from.date, section.to.date);
  const end = section.to.time
    ? (minutesOf({ day: days, time: section.to.time }) ?? 0)
    : (days + 1) * 1440;
  return { start, end };
}

/** 대상이 똑같은지 볼 열쇠(순서 무시). 쉬는 시간은 대상이 없다(서버가 비운다) */
const targetKey = (item: DraftItem) =>
  item.kind === 'BREAK' ? '' : [...item.trackIds].sort().join(',');

const URL = /^https:\/\/\S+$/;
const COORD = /^-?\d+(\.\d+)?$/;
const oneLineOver = (value: string, max: number) =>
  value.includes('\n') || value.trim().length > max;

/**
 * 저장 전 검사. 항목 key마다 그 항목의 문제(칸 옆에 보인다)와, 저장 줄에 보일 문제 목록.
 * 겹침 · 전체 시간 밖은 서버 시간표 API "규칙"과 같다: 한 섹션 안에서 대상(trackIds)이 똑같은 항목끼리만 겹침을 본다
 */
export function checkDraft(
  draft: TimetableDraft,
  sections: TimetableSectionInfo[],
) {
  const byItem = new Map<string, string[]>();
  const add = (key: string, message: string) => {
    const list = byItem.get(key) ?? [];
    if (!list.includes(message)) list.push(message);
    byItem.set(key, list);
  };
  const general: string[] = [];
  if (draft.items.length > LIMITS.items)
    general.push(`항목은 ${LIMITS.items}개까지 넣을 수 있어요`);

  for (const item of draft.items) {
    const plain = item.kind === 'ITEM';
    if (item.title.trim() === '') add(item.key, '제목을 넣어 주세요');
    else if (oneLineOver(item.title, LIMITS.title))
      add(item.key, `제목은 한 줄 ${LIMITS.title}자까지예요`);
    const start = minutesOf(item.start);
    const end = minutesOf(item.end);
    if (start === null || end === null)
      add(item.key, '시작 · 끝 시각을 넣어 주세요');
    else if (end <= start) add(item.key, '끝이 시작보다 뒤여야 해요');
    if (!plain) continue;
    if (item.description.length > LIMITS.description)
      add(item.key, `소개는 ${LIMITS.description}자까지예요`);
    const { lat, lng } = item.place;
    if (
      (lat.trim() === '') !== (lng.trim() === '') ||
      (lat.trim() !== '' &&
        (!COORD.test(lat.trim()) ||
          !COORD.test(lng.trim()) ||
          Math.abs(Number(lat)) > 90 ||
          Math.abs(Number(lng)) > 180))
    )
      add(
        item.key,
        '좌표는 위도(-90~90) · 경도(-180~180)를 함께 숫자로 넣어 주세요',
      );
    if (item.online && item.onlineUrl.trim() === '')
      add(item.key, '온라인이면 접속 링크를 넣어 주세요');
    const urls = [
      item.online ? item.onlineUrl : '',
      item.sourceUrl,
      ...item.speakers.map((s) => s.imageUrl),
      ...item.parts.flatMap((p) => p.speakers.map((s) => s.imageUrl)),
    ].filter((url) => url.trim() !== '');
    if (
      urls.some(
        (url) => !URL.test(url.trim()) || url.trim().length > LIMITS.url,
      )
    )
      add(item.key, `링크는 https:// 주소로 ${LIMITS.url}자까지 넣어 주세요`);
    const tags = parseTags(item.tags);
    if (tags.length > LIMITS.tags)
      add(item.key, `태그는 ${LIMITS.tags}개까지예요`);
    if (tags.some((tag) => tag.length > LIMITS.tag))
      add(item.key, `태그 하나는 ${LIMITS.tag}자까지예요`);
    if (new Set(tags).size !== tags.length)
      add(item.key, '같은 태그를 두 번 넣었어요');
    if (oneLineOver(item.label, LIMITS.label))
      add(item.key, `표시 이름은 한 줄 ${LIMITS.label}자까지예요`);
    if (oneLineOver(item.audience, LIMITS.audience))
      add(item.key, `추천 대상은 한 줄 ${LIMITS.audience}자까지예요`);
    const speakers = [
      ...item.speakers,
      ...item.parts.flatMap((p) => p.speakers),
    ];
    if (speakers.some((s) => s.name.trim() === ''))
      add(item.key, '발표자마다 이름을 넣어 주세요');
    if (
      speakers.some(
        (s) =>
          s.name.trim().length > LIMITS.speakerName ||
          s.affiliation.trim().length > LIMITS.speakerText ||
          s.bio.trim().length > LIMITS.speakerText,
      )
    )
      add(
        item.key,
        `발표자 이름은 ${LIMITS.speakerName}자, 소속 · 소개는 ${LIMITS.speakerText}자까지예요`,
      );
    if (item.parts.some((p) => p.title.trim() === ''))
      add(item.key, '파트마다 제목을 넣어 주세요');
  }

  // 겹침: 섹션 × 대상이 같은 항목끼리 시작 순으로 늘어놓고, 앞 항목이 끝나기 전에 시작하면 둘 다 알린다
  const groups = new Map<string, DraftItem[]>();
  for (const item of draft.items) {
    const key = `${item.section}|${targetKey(item)}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  for (const same of groups.values()) {
    const timed = same
      .map((item) => ({
        item,
        start: minutesOf(item.start),
        end: minutesOf(item.end),
      }))
      .filter(
        (t): t is { item: DraftItem; start: number; end: number } =>
          t.start !== null && t.end !== null && t.end > t.start,
      )
      .sort((a, b) => a.start - b.start);
    for (let i = 0; i < timed.length; i++)
      for (let j = i + 1; j < timed.length; j++) {
        if (timed[j].start >= timed[i].end) break;
        // 사용자가 지은 제목 뒤에는 받침을 몰라 조사를 붙이지 않는다
        const overlap = (other: DraftItem) =>
          `시간이 겹쳐요: ${other.title.trim() || '제목 없는 항목'}(같은 대상)`;
        add(timed[i].item.key, overlap(timed[j].item));
        add(timed[j].item.key, overlap(timed[i].item));
      }
  }

  // 전체 시간 밖
  for (const section of sections) {
    const window = windowOf(section);
    if (!window) continue;
    for (const item of draft.items.filter((i) => i.section === section.key)) {
      const start = minutesOf(item.start);
      const end = minutesOf(item.end);
      if (start === null || end === null) continue;
      if (start < window.start || end > window.end)
        add(item.key, '전체 시간 밖이에요');
    }
  }

  const problems = [...general];
  const all = [...byItem.values()].flat();
  // 저장 줄에는 겹침 · 이름이 든 문장 대신 종류만 모아 보인다
  const summary = (message: string) =>
    message.startsWith('시간이 겹쳐요')
      ? '같은 대상의 항목끼리 시간이 겹쳐요'
      : message;
  for (const message of all.map(summary))
    if (!problems.includes(message)) problems.push(message);
  return { byItem, problems };
}

import type {
  Activity,
  ActivityInput,
  DateRange,
  DateTime,
  JoinMode,
  Place,
  Schedule,
  SchedulePhase,
  ScheduleRepeat,
  StageRole,
  StatusOptionKind,
  TrackGroupLabel,
  TrackGroupMode,
  TrackIcon,
} from '@/entities/activity';

// 활동 편집 폼의 초안과 서버 본문 사이의 변환, 충돌 경고 셈(서버 활동 API "구분" · "충돌 경고").
// 폼은 입력 그대로(빈 글자 · 한 줄에 하나)를 들고, 저장할 때만 서버 모양으로 바꾼다.
// 일정 · 선택지 · 묶음 · 항목은 화면용 key를 따로 두고 서버 id는 그대로 들고 다닌다(고치기에서 id를 빼면 새 행이 된다)

/** 날짜(yyyy-MM-dd)와 시각(HH:mm). 빈 글자는 모름 */
export type DraftDateTime = { date: string; time: string };
export type DraftRange = { from: DraftDateTime; to: DraftDateTime };
export type DraftPlace = {
  name: string;
  address: string;
  short: string;
  lat: string;
  lng: string;
};

export type DraftOption = {
  key: string;
  id?: string;
  kind: StatusOptionKind;
  label: string;
};

export type DraftSchedule = {
  key: string;
  id?: string;
  phase: SchedulePhase;
  title: string;
  /** 날짜가 정해지지 않은 일정(글자 날짜) */
  undated: boolean;
  dateLabel: string;
  from: DraftDateTime;
  to: DraftDateTime;
  options: DraftOption[];
  /** 이 화면이 편집하지 않는 칸: 받은 그대로 들고 있다가 저장 때 다시 보낸다(고치기는 전체 바꾸기라 빼면 지워진다) */
  place: Place | null;
  onlineUrl: string | null;
  repeat: ScheduleRepeat | null;
  /** 가리키는 선발 단계(단계의 key)와 역할. 선발 과정 일정이고 단계를 적은 활동일 때만 보낸다 */
  stage: DraftStageRef | null;
};

/** 일정이 가리키는 선발 단계: 본문에서는 자리(index)지만 초안은 단계의 key로 들어 단계를 옮기거나 빼도 따라간다 */
export type DraftStageRef = { key: string; role: StageRole };

/** 선발 단계(순서와 이름) */
export type DraftStage = { key: string; id?: string; name: string };

/**
 * 항목 일정: replaces는 대신하는 기본 일정의 key(null이면 기본 일정에 더하는 일정).
 * 이 화면은 고르지 않고 받은 값을 그대로 들고 있다: #248 뒤 서버는 늘 null을 주고(null이 아니면 400),
 * 그 전 서버에서는 받은 대신하기를 지우지 않으려고 되돌려 보낸다
 */
export type DraftTrackSchedule = DraftSchedule & { replaces: string | null };

/** 항목이 덮어쓸 수 있는 칸(일정은 따로) */
export const OVERRIDE_FIELDS = [
  'place',
  'eligibility',
  'preferredEligibility',
  'fee',
  'benefits',
  'period',
] as const;
export type OverrideField = (typeof OVERRIDE_FIELDS)[number];

export const FIELD_LABELS: Record<OverrideField | 'schedules', string> = {
  place: '장소',
  eligibility: '필수 자격',
  preferredEligibility: '우대 자격',
  fee: '참여비',
  benefits: '혜택',
  period: '활동 기간',
  schedules: '일정',
};

export type DraftOverrides = {
  /** 켠 칸만 덮어쓴다. 켜도 값이 비면 서버는 덮어쓰지 않는 것으로 저장한다 */
  on: Record<OverrideField, boolean>;
  place: DraftPlace;
  eligibility: string;
  preferredEligibility: string;
  fee: string;
  benefits: string;
  period: DraftRange;
};

export type DraftTrack = {
  key: string;
  id?: string;
  name: string;
  overrides: DraftOverrides;
  schedules: DraftTrackSchedule[];
};

export type DraftGroup = {
  key: string;
  id?: string;
  label: TrackGroupLabel;
  name: string;
  icon: TrackIcon | null;
  mode: TrackGroupMode;
  tracks: DraftTrack[];
};

/**
 * 항목을 둘 이상 붙인 일정그룹. trackKeys는 붙인 항목의 key(저장된 항목은 key가 서버 id다).
 * 서버는 저장된 항목의 id만 받으므로 새 항목은 활동을 먼저 저장한 뒤 붙인다
 */
export type DraftScheduleGroup = {
  key: string;
  id?: string;
  trackKeys: string[];
  schedules: DraftSchedule[];
};

export type Draft = {
  name: string;
  recruitment: DraftRange;
  period: DraftRange;
  place: DraftPlace;
  applyUrl: string;
  officialUrl: string;
  /** 한 줄에 하나 */
  eligibility: string;
  preferredEligibility: string;
  fee: string;
  /** 한 줄에 하나 */
  benefits: string;
  schedules: DraftSchedule[];
  groups: DraftGroup[];
  /** 항목을 둘 이상 붙인 일정그룹(빼면 서버가 지운다) */
  scheduleGroups: DraftScheduleGroup[];
  /** 선발 단계. 적으면 모든 선발 과정 일정이 단계를 가리켜야 한다(서버 400) */
  stages: DraftStage[];
  joinMode: JoinMode;
  capacity: string;
  minParticipants: string;
};

export const JOIN_MODES = [
  'EXTERNAL',
  'INSTANT',
  'APPROVAL',
] as const satisfies JoinMode[];

export const newKey = () => crypto.randomUUID();

const EMPTY_DATE_TIME: DraftDateTime = { date: '', time: '' };
const EMPTY_RANGE: DraftRange = {
  from: EMPTY_DATE_TIME,
  to: EMPTY_DATE_TIME,
};
const EMPTY_PLACE: DraftPlace = {
  name: '',
  address: '',
  short: '',
  lat: '',
  lng: '',
};

const fromDateTime = (value: DateTime | null): DraftDateTime => ({
  date: value?.date ?? '',
  time: value?.time ?? '',
});
const fromRange = (range: DateRange | null): DraftRange => ({
  from: fromDateTime(range?.from ?? null),
  to: fromDateTime(range?.to ?? null),
});
export const fromPlace = (place: Place | null): DraftPlace => ({
  name: place?.name ?? '',
  address: place?.address ?? '',
  short: place?.short ?? '',
  lat: place?.lat?.toString() ?? '',
  lng: place?.lng?.toString() ?? '',
});
const fromLines = (lines: string[] | null) => (lines ?? []).join('\n');
const fromSchedule = (
  schedule: Schedule,
  stageKeys: string[],
): DraftSchedule => ({
  key: schedule.id ?? newKey(),
  id: schedule.id,
  phase: schedule.phase,
  title: schedule.title,
  undated: schedule.from === null,
  dateLabel: schedule.dateLabel ?? '',
  from: fromDateTime(schedule.from),
  to: fromDateTime(schedule.to),
  options: schedule.statusOptions.map((option) => ({
    key: option.id ?? newKey(),
    ...option,
  })),
  place: schedule.place ?? null,
  onlineUrl: schedule.onlineUrl ?? null,
  repeat: schedule.repeat ?? null,
  stage:
    schedule.stage && stageKeys[schedule.stage.index] !== undefined
      ? { key: stageKeys[schedule.stage.index], role: schedule.stage.role }
      : null,
});

export const newSchedule = (phase: SchedulePhase): DraftSchedule => ({
  key: newKey(),
  phase,
  title: '',
  undated: false,
  dateLabel: '',
  from: EMPTY_DATE_TIME,
  to: EMPTY_DATE_TIME,
  options: [],
  place: null,
  onlineUrl: null,
  repeat: null,
  stage: null,
});

/** 상태 선택지 하나 더하기: 통과 · 탈락이 없으면 그것부터(이름도 채운다), 다음은 그 밖 */
export function newOption(options: DraftOption[]): DraftOption {
  const has = (kind: StatusOptionKind) =>
    options.some((option) => option.kind === kind);
  if (!has('PASSED')) return { key: newKey(), kind: 'PASSED', label: '합격' };
  if (!has('FAILED')) return { key: newKey(), kind: 'FAILED', label: '불합격' };
  return { key: newKey(), kind: 'OTHER', label: '' };
}

export const newTrack = (name = ''): DraftTrack => ({
  key: newKey(),
  name,
  overrides: {
    on: {
      place: false,
      eligibility: false,
      preferredEligibility: false,
      fee: false,
      benefits: false,
      period: false,
    },
    place: EMPTY_PLACE,
    eligibility: '',
    preferredEligibility: '',
    fee: '',
    benefits: '',
    period: EMPTY_RANGE,
  },
  schedules: [],
});

export const newGroup = (): DraftGroup => ({
  key: newKey(),
  label: 'TRACK',
  name: '',
  icon: null,
  // 새 구분은 방식을 꼭 보낸다(서버 "구분의 방식"). 지금까지처럼 지원할 때 고르는 구분이다
  mode: 'APPLY',
  tracks: [newTrack()],
});

/** 새 활동의 빈 초안 */
export const emptyDraft = (): Draft => ({
  name: '',
  recruitment: EMPTY_RANGE,
  period: EMPTY_RANGE,
  place: EMPTY_PLACE,
  applyUrl: '',
  officialUrl: '',
  eligibility: '',
  preferredEligibility: '',
  fee: '',
  benefits: '',
  schedules: [],
  groups: [],
  scheduleGroups: [],
  stages: [],
  joinMode: 'EXTERNAL',
  capacity: '',
  minParticipants: '',
});

/** 받은 활동을 초안으로. 항목 일정의 대신하는 기본 일정은 replacesScheduleId(없으면 자리)로 찾는다 */
export function toDraft(activity: Activity): Draft {
  // #248 전 서버는 selectionStages · scheduleGroups를 싣지 않는다(빈 목록으로 읽는다)
  const stages = (activity.selectionStages ?? []).map((stage) => ({
    key: stage.id ?? newKey(),
    id: stage.id,
    name: stage.name,
  }));
  const stageKeys = stages.map((stage) => stage.key);
  const read = (schedule: Schedule) => fromSchedule(schedule, stageKeys);
  const schedules = activity.schedules.map(read);
  return {
    name: activity.name,
    recruitment: fromRange(activity.recruitment),
    period: fromRange(activity.period),
    place: fromPlace(activity.place),
    applyUrl: activity.applyUrl ?? '',
    officialUrl: activity.officialUrl ?? '',
    eligibility: fromLines(activity.eligibility),
    preferredEligibility: fromLines(activity.preferredEligibility),
    fee: activity.fee ?? '',
    benefits: fromLines(activity.benefits),
    schedules,
    groups: activity.trackGroups.map((group) => ({
      key: group.id ?? newKey(),
      id: group.id,
      label: group.label,
      name: group.name,
      icon: group.icon,
      // #248 전 서버는 이 칸이 없고 그때의 구분은 모두 지원할 때 고르는 것이다
      mode: group.mode ?? 'APPLY',
      tracks: group.tracks.map((track) => {
        const o = track.overrides;
        return {
          key: track.id ?? newKey(),
          id: track.id,
          name: track.name,
          overrides: {
            on: {
              place: o.place !== null,
              eligibility: o.eligibility !== null,
              preferredEligibility: o.preferredEligibility !== null,
              fee: o.fee !== null,
              benefits: o.benefits !== null,
              period: o.period !== null,
            },
            place: fromPlace(o.place),
            eligibility: fromLines(o.eligibility),
            preferredEligibility: fromLines(o.preferredEligibility),
            fee: o.fee ?? '',
            benefits: fromLines(o.benefits),
            period: fromRange(o.period),
          },
          schedules: o.schedules.map((schedule) => {
            const base =
              schedules.find(
                (item) =>
                  schedule.replacesScheduleId &&
                  item.id === schedule.replacesScheduleId,
              ) ??
              (schedule.replaces !== null
                ? schedules[schedule.replaces]
                : undefined);
            return { ...read(schedule), replaces: base?.key ?? null };
          }),
        };
      }),
    })),
    // 저장된 항목의 key는 서버 id라 trackIds가 그대로 key다
    scheduleGroups: (activity.scheduleGroups ?? []).map((group) => ({
      key: group.id ?? newKey(),
      id: group.id,
      trackKeys: [...group.trackIds],
      schedules: group.schedules.map(read),
    })),
    stages,
    // 이 화면이 모르는 참여 방식도 받은 값 그대로 둔다(고치기는 전체 바꾸기라 바꾸면 서버 값을 덮어쓴다)
    joinMode: activity.joinMode,
    capacity: activity.capacity?.toString() ?? '',
    minParticipants: activity.minParticipants?.toString() ?? '',
  };
}

/** 한 줄에 하나인 입력을 목록으로: 앞뒤 공백을 지우고 빈 줄은 버린다 */
export const parseLines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

const text = (value: string) => (value.trim() === '' ? null : value.trim());

const toDateTime = (value: DraftDateTime): DateTime | null =>
  value.date === '' ? null : { date: value.date, time: value.time || null };

const toRange = (range: DraftRange): DateRange => ({
  from: toDateTime(range.from),
  to: toDateTime(range.to),
});

const number = (value: string) =>
  value.trim() === '' ? null : Number(value.trim());

export function toPlace(place: DraftPlace): Place | null {
  const value = {
    name: text(place.name),
    address: text(place.address),
    short: text(place.short),
    lat: number(place.lat),
    lng: number(place.lng),
  };
  return Object.values(value).every((v) => v === null) ? null : value;
}

function toSchedule(
  schedule: DraftSchedule,
  stageIndex: Map<string, number>,
): Schedule {
  const stage = schedule.stage ? stageIndex.get(schedule.stage.key) : undefined;
  return {
    ...(schedule.id && { id: schedule.id }),
    phase: schedule.phase,
    title: schedule.title.trim(),
    from: schedule.undated ? null : toDateTime(schedule.from),
    to: schedule.undated ? null : toDateTime(schedule.to),
    dateLabel: schedule.undated ? text(schedule.dateLabel) : null,
    // 선택지는 선발 과정의 일정에만 달 수 있다(활동 일정에 보내면 400)
    statusOptions:
      schedule.phase === 'SELECTION'
        ? schedule.options.map((option) => ({
            ...(option.id && { id: option.id }),
            kind: option.kind,
            label: option.label.trim(),
          }))
        : [],
    // occurrences는 응답 전용이라 보내지 않는다
    place: schedule.place,
    onlineUrl: schedule.onlineUrl,
    // 반복은 날짜가 있는 활동 일정에만 달 수 있다(아니면 400). 전환한 일정은 보낼 때만 뺀다: 되돌리면 초안의 값이 다시 간다
    repeat:
      schedule.phase === 'ACTIVITY' && !schedule.undated
        ? schedule.repeat
        : null,
    // 단계는 선발 과정의 일정만 가리킨다(활동 일정에 보내면 400). 단계를 빼면 그것을 가리키던 일정은 가리키지 않는다
    stage:
      schedule.phase === 'SELECTION' && schedule.stage && stage !== undefined
        ? { index: stage, role: schedule.stage.role }
        : null,
  };
}

/** 덮어쓰기 칸 하나의 값(켜지 않았거나 비었으면 null: 서버도 빈 값은 덮어쓰지 않는 것으로 저장한다) */
function overrideValue(overrides: DraftOverrides, field: OverrideField) {
  if (!overrides.on[field]) return null;
  switch (field) {
    case 'place':
      return toPlace(overrides.place);
    case 'fee':
      return text(overrides.fee);
    case 'period': {
      const range = toRange(overrides.period);
      return range.from === null && range.to === null ? null : range;
    }
    default: {
      const lines = parseLines(overrides[field]);
      return lines.length === 0 ? null : lines;
    }
  }
}

/** 초안을 서버 본문으로. 바깥 신청이면 정원 · 최소 인원은 보내지 않는다(서버 400) */
export function toInput(draft: Draft, programId: string): ActivityInput {
  const app = draft.joinMode !== 'EXTERNAL';
  const baseIndex = new Map(
    draft.schedules.map((schedule, index) => [schedule.key, index]),
  );
  const stageIndex = new Map(
    draft.stages.map((stage, index) => [stage.key, index]),
  );
  const write = (schedule: DraftSchedule) => toSchedule(schedule, stageIndex);
  const trackIds = new Map(
    draft.groups.flatMap((g) => g.tracks).map((t) => [t.key, t.id]),
  );
  return {
    programId,
    name: draft.name.trim(),
    recruitment: toRange(draft.recruitment),
    period: toRange(draft.period),
    place: toPlace(draft.place),
    applyUrl: text(draft.applyUrl),
    officialUrl: text(draft.officialUrl),
    eligibility: parseLines(draft.eligibility),
    preferredEligibility: parseLines(draft.preferredEligibility),
    fee: text(draft.fee),
    benefits: parseLines(draft.benefits),
    schedules: draft.schedules.map(write),
    trackGroups: draft.groups.map((group) => ({
      ...(group.id && { id: group.id }),
      label: group.label,
      name: group.name.trim(),
      icon: group.icon,
      mode: group.mode,
      tracks: group.tracks.map((track) => ({
        ...(track.id && { id: track.id }),
        name: track.name.trim(),
        overrides: {
          place: overrideValue(track.overrides, 'place') as Place | null,
          eligibility: overrideValue(track.overrides, 'eligibility') as
            string[] | null,
          preferredEligibility: overrideValue(
            track.overrides,
            'preferredEligibility',
          ) as string[] | null,
          fee: overrideValue(track.overrides, 'fee') as string | null,
          benefits: overrideValue(track.overrides, 'benefits') as
            string[] | null,
          period: overrideValue(track.overrides, 'period') as DateRange | null,
          // 받은 대신하기를 본문 schedules의 자리로 되돌려 보낸다(기본 일정을 빼거나 옮기면 자리도 함께 바뀐다).
          // #248 뒤 서버는 늘 null을 주므로 늘 null이 간다(null이 아니면 400)
          schedules: track.schedules.map((schedule) => ({
            ...write(schedule),
            replaces:
              schedule.replaces === null
                ? null
                : (baseIndex.get(schedule.replaces) ?? null),
          })),
        },
      })),
    })),
    // 빠진 항목(지운 항목)은 싣지 않는다. 새 항목(id 없음)이 남으면 저장 전 검사가 막는다
    scheduleGroups: draft.scheduleGroups.map((group) => ({
      ...(group.id && { id: group.id }),
      trackIds: group.trackKeys
        .map((key) => trackIds.get(key))
        .filter((id): id is string => Boolean(id)),
      schedules: group.schedules.map(write),
    })),
    selectionStages: draft.stages.map((stage) => ({
      ...(stage.id && { id: stage.id }),
      name: stage.name.trim(),
    })),
    joinMode: draft.joinMode,
    capacity: app ? number(draft.capacity) : null,
    minParticipants: app ? number(draft.minParticipants) : null,
  };
}

/** 충돌 경고 하나: 같은 칸(또는 같은 기본 일정)을 덮어쓰는 묶음들. 묶음 순서상 마지막 묶음이 이긴다 */
export type Conflict = {
  key: string;
  field: OverrideField | 'schedules';
  /** field가 schedules일 때 대신당하는 기본 일정의 제목 */
  scheduleTitle?: string;
  groups: { name: string; tracks: string[] }[];
};

/**
 * 저장 전 충돌 경고(서버 trackConflicts와 같은 규칙): 서로 다른 묶음의 항목이 같은 칸을 덮어쓰거나 같은 기본 일정을 대신하는 곳.
 * 같은 묶음 안의 항목끼리, 더하는 일정끼리는 충돌이 아니다. 비어 있어 덮어쓰지 않는 칸은 세지 않는다
 */
export function conflicts(draft: Draft): Conflict[] {
  const result: Conflict[] = [];
  const collect = (hit: (track: DraftTrack) => boolean): Conflict['groups'] =>
    draft.groups
      .map((group) => ({
        name: group.name.trim() || '이름 없는 묶음',
        tracks: group.tracks
          .filter(hit)
          .map((track) => track.name.trim() || '이름 없는 항목'),
      }))
      .filter((group) => group.tracks.length > 0);

  for (const field of OVERRIDE_FIELDS) {
    const groups = collect(
      (track) => overrideValue(track.overrides, field) !== null,
    );
    if (groups.length > 1) result.push({ key: field, field, groups });
  }
  for (const base of draft.schedules) {
    const groups = collect((track) =>
      track.schedules.some((schedule) => schedule.replaces === base.key),
    );
    if (groups.length > 1)
      result.push({
        key: `schedule-${base.key}`,
        field: 'schedules',
        scheduleTitle: base.title.trim() || '제목 없는 일정',
        groups,
      });
  }
  return result;
}

/**
 * 한 항목을 골랐을 때 보이는 일정(서버 활동 API "해석 규칙"을 항목 하나로): 기본 일정마다 그 항목이 대신하면
 * 대신하는 일정들을, 아니면 기본 일정을 내고, 더하는 일정은 끝에 붙인다. 보기 전환의 미리 보기에 쓴다
 */
export function resolvedSchedules(draft: Draft, track: DraftTrack) {
  const out: (DraftSchedule & { fromTrack: boolean })[] = [];
  for (const base of draft.schedules) {
    const replacing = track.schedules.filter(
      (schedule) => schedule.replaces === base.key,
    );
    if (replacing.length === 0) out.push({ ...base, fromTrack: false });
    else out.push(...replacing.map((item) => ({ ...item, fromTrack: true })));
  }
  out.push(
    ...track.schedules
      .filter(
        (schedule) =>
          schedule.replaces === null ||
          !draft.schedules.some((base) => base.key === schedule.replaces),
      )
      .map((item) => ({ ...item, fromTrack: true })),
  );
  return out;
}

/** 목록의 i번째를 d만큼 옮긴다(제자리에서) */
export function move<T>(list: T[], index: number, d: -1 | 1) {
  const [item] = list.splice(index, 1);
  list.splice(index + d, 0, item);
}

/** 목록에서 index 줄을 뺀 뒤 초점을 둘 줄: 다음 줄, 없으면 앞 줄, 둘 다 없으면 null */
export const neighborKey = (list: { key: string }[], index: number) =>
  (list[index + 1] ?? list[index - 1])?.key ?? null;

/**
 * 끝이 시작보다 앞서는지(서버 규칙): 날짜로 견주고, 같은 날이면 둘 다 시각이 있을 때만 시각으로 견준다.
 * 한쪽이라도 날짜가 없으면 견주지 않는다
 */
export function endsBefore(from: DraftDateTime, to: DraftDateTime) {
  if (from.date === '' || to.date === '') return false;
  if (to.date !== from.date) return to.date < from.date;
  return from.time !== '' && to.time !== '' && to.time < from.time;
}

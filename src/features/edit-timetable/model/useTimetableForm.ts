import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from '@dearby/design-system';
import type { Activity } from '@/entities/activity';
import {
  updateTimetable,
  useSetTimetable,
  type Timetable,
  type TimetableInput,
  type TimetableItemKind,
} from '@/entities/timetable';
import { ApiError } from '@/shared/api';
import {
  ACTIVITY_SECTION,
  checkDraft,
  duplicateItem,
  newItem,
  sectionsOf,
  toDraft,
  toInput,
  tracksOf,
  type DraftItem,
  type TimetableDraft,
} from '../lib/draft';

/** 초안을 고치는 함수(복사본을 받아 바꾼다) */
type Edit = (mutate: (draft: TimetableDraft) => void) => void;

/** 같은 섹션 안에서 key 항목의 앞 · 뒤 항목 자리(전체 목록의 자리) */
function neighborIndex(items: DraftItem[], key: string, dir: -1 | 1) {
  const index = items.findIndex((i) => i.key === key);
  if (index < 0) return -1;
  const section = items[index].section;
  for (let i = index + dir; i >= 0 && i < items.length; i += dir)
    if (items[i].section === section) return i;
  return -1;
}

/** 서버 400 detail의 첫 항목 자리(items[3].start.time → 3). 자리가 없는 규칙(겹침 등)은 null */
function itemIndexOf(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 400 || !error.detail)
    return null;
  const match = /items\[(\d+)\]/.exec(error.detail);
  return match ? Number(match[1]) : null;
}

/**
 * 시간표 편집 폼의 상태와 저장(PUT 전체 바꾸기). 저장하면 응답으로 초안을 다시 만든다: 새 항목이 id를 받아야
 * 다음 저장에서 그 항목(과 담은 기록)이 남는다. 더하기 · 빼기는 다음에 초점을 둘 줄의 key를 돌려준다
 */
export function useTimetableForm({
  activity,
  timetable,
}: {
  activity: Activity;
  timetable: Timetable;
}) {
  const [received, setReceived] = useState(timetable);
  const [draft, setDraft] = useState<TimetableDraft>(() => toDraft(timetable));
  /** 항목이 없어도 펼쳐 둔 일정 섹션(항목을 넣으려고 고른 것) */
  const [opened, setOpened] = useState<string[]>([]);
  const setTimetable = useSetTimetable();
  const sections = sectionsOf(activity, received);
  const tracks = tracksOf(activity);

  const edit: Edit = (mutate) =>
    setDraft((current) => {
      const next = structuredClone(current);
      mutate(next);
      return next;
    });

  const save = useMutation({
    mutationFn: ({ input }: { input: TimetableInput; keys: string[] }) =>
      updateTimetable(activity.id, input),
    onSuccess: (saved) => {
      setTimetable(saved);
      setReceived(saved);
      setDraft(toDraft(saved));
      setOpened([]);
      toast('시간표를 저장했어요');
    },
  });

  const { byItem, problems } = checkDraft(draft, sections);
  const valid = problems.length === 0;
  const index = itemIndexOf(save.error);
  /** 서버 400이 가리킨 항목(보낸 본문의 자리로 찾는다) */
  const errorItemKey =
    save.isError && index !== null
      ? (save.variables?.keys[index] ?? null)
      : null;
  const savedIds = new Set(
    received.sections.flatMap((s) => s.items.map((i) => i.id)),
  );
  const kept = new Set(draft.items.flatMap((i) => (i.id ? [i.id] : [])));
  const removedCount = [...savedIds].filter((id) => !kept.has(id)).length;
  const visible = sections.filter(
    (s) =>
      s.key === ACTIVITY_SECTION ||
      opened.includes(s.key) ||
      draft.items.some((i) => i.section === s.key),
  );

  return {
    activity,
    draft,
    edit,
    sections,
    /** 그릴 섹션: 활동 전체와 항목이 있거나 펼친 일정 */
    visibleSections: visible,
    /** 아직 항목이 없는 일정(시간표를 넣을 곳으로 고른다) */
    hiddenSections: sections.filter((s) => !visible.includes(s)),
    tracks,
    usedTags: [
      ...new Set(
        draft.items.flatMap((i) =>
          i.kind === 'ITEM'
            ? i.tags
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean)
            : [],
        ),
      ),
    ],
    issuesOf: (key: string) => byItem.get(key) ?? [],
    problems,
    valid,
    /** 저장하면 지워질, 받은 시간표의 항목 수(그 항목을 담은 기록도 지워진다) */
    removedCount,
    save,
    errorItemKey,
    submit: () => {
      if (valid && !save.isPending) save.mutate(toInput(draft, sections));
    },
    openSection: (key: string) =>
      setOpened((list) => (list.includes(key) ? list : [...list, key])),
    items: {
      /** 섹션 끝에 항목 더하기(앞 항목이 끝나는 때에 시작) */
      add: (sectionKey: string, kind: TimetableItemKind) => {
        const section = sections.find((s) => s.key === sectionKey);
        if (!section) return null;
        const item = newItem(section, draft.items, kind);
        edit((d) => {
          const last = d.items.findLastIndex((i) => i.section === sectionKey);
          d.items.splice(last < 0 ? d.items.length : last + 1, 0, item);
        });
        return item.key;
      },
      update: (key: string, mutate: (item: DraftItem) => void) =>
        edit((d) => {
          const item = d.items.find((i) => i.key === key);
          if (item) mutate(item);
        }),
      /** 같은 섹션 안에서 위 · 아래로(서버는 시작 순으로 늘어놓고, 시작이 같으면 이 순서다) */
      move: (key: string, dir: -1 | 1) =>
        edit((d) => {
          const from = d.items.findIndex((i) => i.key === key);
          const to = neighborIndex(d.items, key, dir);
          if (from < 0 || to < 0) return;
          [d.items[from], d.items[to]] = [d.items[to], d.items[from]];
        }),
      /** 바로 아래에 복제(id 없이 새 항목) */
      duplicate: (key: string) => {
        const source = draft.items.find((i) => i.key === key);
        if (!source) return null;
        const copy = duplicateItem(source);
        edit((d) => {
          d.items.splice(d.items.findIndex((i) => i.key === key) + 1, 0, copy);
        });
        return copy.key;
      },
      /** 빼기. 다음에 초점을 둘 같은 섹션의 이웃 key(없으면 null) */
      remove: (key: string) => {
        const next =
          draft.items[neighborIndex(draft.items, key, 1)]?.key ??
          draft.items[neighborIndex(draft.items, key, -1)]?.key ??
          null;
        edit((d) => {
          d.items = d.items.filter((i) => i.key !== key);
        });
        return next;
      },
      /** 다른 섹션으로 옮기기(그 섹션의 끝으로) */
      moveTo: (key: string, sectionKey: string) =>
        edit((d) => {
          const index = d.items.findIndex((i) => i.key === key);
          if (index < 0) return;
          const [item] = d.items.splice(index, 1);
          item.section = sectionKey;
          const last = d.items.findLastIndex((i) => i.section === sectionKey);
          d.items.splice(last < 0 ? d.items.length : last + 1, 0, item);
        }),
      /** 대상 트랙 켜고 끄기. 켠 항목은 구분 순서로 둔다 */
      toggleTrack: (key: string, trackId: string, on: boolean) =>
        edit((d) => {
          const item = d.items.find((i) => i.key === key);
          if (!item) return;
          const order = tracks.map((t) => t.id);
          const rest = item.trackIds.filter((id) => id !== trackId);
          item.trackIds = on
            ? [...rest, trackId].sort(
                (a, b) => order.indexOf(a) - order.indexOf(b),
              )
            : rest;
        }),
    },
  };
}

export type TimetableForm = ReturnType<typeof useTimetableForm>;

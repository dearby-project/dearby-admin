'use client';

import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Checkbox,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
  toast,
} from '@dearby/design-system';
import {
  formatRange,
  repeatSummary,
  scheduleEntries,
  useRefreshActivities,
  type Activity,
  type ScheduleEntry,
} from '@/entities/activity';
import {
  assignmentErrorMessage,
  CHAPTER_FIELD_MESSAGES,
  invalidFields,
  useRefreshAssignments,
  useUpdateChapters,
  type Chapter,
} from '@/entities/assignment';
import { focusRow, RowActions, Section } from '@/shared/ui';
import {
  chapterProblems,
  LIMITS,
  newChapter,
  nextName,
  toDraft,
  toInput,
  type DraftChapter,
} from '../lib/draft';

/** 받은 챕터의 저장되는 칸만(기간 · 과제는 응답만이라 다시 받아도 초안을 지우지 않는다) */
const shapeOf = (chapters: Chapter[]) =>
  JSON.stringify(
    chapters.map(({ id, name, scheduleIds }) => ({ id, name, scheduleIds })),
  );

/**
 * 챕터(서버 챕터와 과제 API "챕터"): 이름 · 순서 · 속한 일정을 고치고 "챕터 저장하기"로 통째로 바꾼다(PUT).
 * 기간은 서버가 속한 일정과 과제로 계산한 값을 보인다. 과제는 과제 시트의 챕터 칸으로 넣는다
 */
export function ChaptersSection({
  activity,
  chapters,
}: {
  activity: Activity;
  chapters: Chapter[];
}) {
  return (
    <ChaptersEditor
      // 저장하거나 다른 곳에서 바뀌면 받은 것으로 초안을 다시 만든다(새 챕터가 id를 받는다)
      key={shapeOf(chapters)}
      activity={activity}
      chapters={chapters}
    />
  );
}

function ChaptersEditor({
  activity,
  chapters,
}: {
  activity: Activity;
  chapters: Chapter[];
}) {
  const addId = useId();
  const [drafts, setDrafts] = useState(() => chapters.map(toDraft));
  const schedules = scheduleEntries(activity);
  const update = useUpdateChapters(activity.id);
  const refreshAssignments = useRefreshAssignments(activity.id);
  const refreshActivities = useRefreshActivities();
  const body = drafts.map(toInput);
  const received = chapters.map((c) =>
    toInput({ key: c.id, id: c.id, name: c.name, scheduleIds: c.scheduleIds }),
  );
  const changed = JSON.stringify(body) !== JSON.stringify(received);
  const problems = chapterProblems(drafts);
  const full = drafts.length >= LIMITS.chapters;
  const removed = chapters.filter((c) => !drafts.some((d) => d.id === c.id));
  const removedAssignments = removed.reduce(
    (sum, c) => sum + c.assignmentIds.length,
    0,
  );
  const save = useMutation({
    mutationFn: () => update(body),
    onSuccess: () => toast('챕터를 저장했어요'),
    onError: (error) => {
      // 없는 일정 · 챕터: 그사이 활동의 일정이나 챕터가 바뀌었을 수 있다
      const fields = invalidFields(error);
      if (
        fields.includes('chapters.scheduleIds') ||
        fields.includes('chapters.id')
      ) {
        void refreshAssignments();
        void refreshActivities();
      }
    },
  });

  const edit = (key: string, change: Partial<DraftChapter>) =>
    setDrafts((prev) =>
      prev.map((d) => (d.key === key ? { ...d, ...change } : d)),
    );
  const move = (index: number, d: -1 | 1) =>
    setDrafts((prev) => {
      const next = [...prev];
      [next[index], next[index + d]] = [next[index + d], next[index]];
      return next;
    });
  /** 일정 넣기 · 빼기. 넣으면 다른 챕터에서 옮겨 온다(일정은 챕터 하나에만 속한다) */
  const toggleSchedule = (key: string, scheduleId: string, on: boolean) => {
    const order = schedules.map((s) => s.id);
    setDrafts((prev) =>
      prev.map((d) => {
        const rest = d.scheduleIds.filter((id) => id !== scheduleId);
        if (d.key !== key || !on) return { ...d, scheduleIds: rest };
        return {
          ...d,
          scheduleIds: [...rest, scheduleId].sort(
            (a, b) => order.indexOf(a) - order.indexOf(b),
          ),
        };
      }),
    );
  };

  return (
    <Section
      title="챕터"
      actions={
        <Button
          id={addId}
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          aria-disabled={full || save.isPending}
          className="aria-disabled:opacity-50"
          onClick={() => {
            if (full || save.isPending) return;
            const chapter = newChapter(nextName(drafts));
            setDrafts((prev) => [...prev, chapter]);
            focusRow(chapter.key, addId);
          }}
        >
          챕터
        </Button>
      }
    >
      <Text variant="caption" tone="muted" className="px-1">
        {`일정과 과제를 묶는 단위예요 (${LIMITS.chapters}개까지). 보이는 순서가 챕터의 순서이고, 기간은 속한 일정과 과제로 정해져요. 일정은 챕터 하나에만 넣을 수 있고, 반복 일정은 회차가 아니라 일정째로 넣어요`}
      </Text>
      {drafts.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          챕터가 없어요. 챕터 없이 일정과 과제만 둬도 돼요
        </Text>
      ) : (
        <ol className="flex flex-col gap-3">
          {drafts.map((draft, index) => (
            <ChapterRow
              key={draft.key}
              draft={draft}
              index={index}
              last={index === drafts.length - 1}
              received={chapters.find((c) => c.id === draft.id)}
              drafts={drafts}
              schedules={schedules}
              onEdit={(change) => edit(draft.key, change)}
              onToggle={(scheduleId, on) =>
                toggleSchedule(draft.key, scheduleId, on)
              }
              onUp={() => move(index, -1)}
              onDown={() => move(index, 1)}
              onRemove={() => {
                const neighbor = drafts[index + 1] ?? drafts[index - 1];
                setDrafts((prev) => prev.filter((d) => d.key !== draft.key));
                focusRow(neighbor?.key ?? null, addId);
              }}
            />
          ))}
        </ol>
      )}
      <div className="flex flex-col gap-2 border-t border-border pt-3">
        {problems.length > 0 && (
          <Text variant="caption" tone="muted">
            {problems.join(' · ')}
          </Text>
        )}
        {removed.length > 0 && (
          <Text variant="caption" tone="amber">
            {`저장하면 챕터 ${removed.length}개가 지워져요. 그 일정${removedAssignments > 0 ? `과 과제 ${removedAssignments}개` : ''}는 챕터 없이 남아요`}
          </Text>
        )}
        {save.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {assignmentErrorMessage(
              save.error,
              '챕터를 저장하지 못했어요. 다시 시도해 주세요',
              CHAPTER_FIELD_MESSAGES,
            )}
          </Text>
        )}
        <Button
          type="button"
          className="self-end aria-disabled:opacity-50"
          aria-disabled={!changed || problems.length > 0 || save.isPending}
          onClick={() => {
            if (changed && problems.length === 0 && !save.isPending)
              save.mutate();
          }}
        >
          챕터 저장하기
        </Button>
      </div>
    </Section>
  );
}

const day = new Intl.DateTimeFormat('ko-KR', {
  month: 'numeric',
  day: 'numeric',
  timeZone: 'UTC',
});

/** 일정 한 줄의 때("11. 18. 10:00", 글자 날짜면 그 글자, 반복이면 규칙) */
function whenOf({ schedule }: ScheduleEntry) {
  if (schedule.dateLabel) return schedule.dateLabel;
  if (!schedule.from) return '날짜 없음';
  const first = `${day.format(new Date(`${schedule.from.date}T00:00:00Z`))}${schedule.from.time ? ` ${schedule.from.time}` : ''}`;
  return schedule.repeat
    ? `${first}부터 ${repeatSummary(schedule.repeat)}`
    : first;
}

function ChapterRow({
  draft,
  index,
  last,
  received,
  drafts,
  schedules,
  onEdit,
  onToggle,
  onUp,
  onDown,
  onRemove,
}: {
  draft: DraftChapter;
  index: number;
  last: boolean;
  /** 같은 id의 받은 챕터(새 챕터면 없음) */
  received: Chapter | undefined;
  drafts: DraftChapter[];
  schedules: ScheduleEntry[];
  onEdit: (change: Partial<DraftChapter>) => void;
  onToggle: (scheduleId: string, on: boolean) => void;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const name = `${index + 1}번 챕터`;
  const chosen = schedules.filter((s) => draft.scheduleIds.includes(s.id));
  const sameSchedules =
    received !== undefined &&
    JSON.stringify(received.scheduleIds) === JSON.stringify(draft.scheduleIds);
  const owner = (scheduleId: string) =>
    drafts.find(
      (d) => d.key !== draft.key && d.scheduleIds.includes(scheduleId),
    );
  const period = !received
    ? '저장하면 계산돼요'
    : !received.period.from && !received.period.to
      ? '속한 일정과 과제가 없어요'
      : `${formatRange(received.period)}${sameSchedules ? '' : ' (저장하면 다시 계산돼요)'}`;
  return (
    <li
      data-row={draft.key}
      className="flex flex-col gap-3 rounded-lg border border-border p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="body" weight="semibold" className="tabular-nums">
          {`${index + 1}.`}
        </Text>
        <Text variant="caption" tone="muted" className="flex-1">
          {received ? '' : '새 챕터'}
        </Text>
        <RowActions
          name={name}
          first={index === 0}
          last={last}
          onUp={onUp}
          onDown={onDown}
          onRemove={onRemove}
        />
      </div>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-name`}>
            <span className="sr-only">{`${name} `}</span>
            이름
          </FieldLabel>
          <Input
            id={`${id}-name`}
            value={draft.name}
            maxLength={LIMITS.name}
            placeholder="예: 1주차 · 연결과 커넥션 풀"
            autoComplete="off"
            aria-invalid={draft.name.trim() === '' || undefined}
            onChange={(e) => onEdit({ name: e.target.value })}
          />
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-1 px-1">
        <Text variant="caption" tone="muted" className="tabular-nums">
          {`기간: ${period}`}
        </Text>
        {received && received.assignmentIds.length > 0 && (
          <Text variant="caption" tone="muted">
            {`과제 ${received.assignmentIds.length}개`}
          </Text>
        )}
      </div>
      <div className="flex flex-col gap-2 px-1">
        <div className="flex flex-wrap items-center gap-2">
          <Text variant="caption" tone="muted" className="flex-1">
            {chosen.length === 0
              ? '일정: 없음'
              : `일정 ${chosen.length}개: ${chosen.map((s) => s.schedule.title).join(' · ')}`}
          </Text>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={open}
            aria-controls={`${id}-schedules`}
            aria-label={`${name} 일정 고르기`}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? '일정 접기' : '일정 고르기'}
          </Button>
        </div>
        {open && (
          <fieldset
            id={`${id}-schedules`}
            className="flex flex-col gap-1.5 rounded-md bg-muted/40 p-3"
          >
            <legend className="sr-only">{`${name} 일정`}</legend>
            {schedules.length === 0 ? (
              <Text variant="caption" tone="muted">
                활동에 저장된 일정이 없어요. 활동 편집에서 일정을 먼저 저장해
                주세요
              </Text>
            ) : (
              schedules.map((entry) => {
                const other = owner(entry.id);
                return (
                  <label
                    key={entry.id}
                    className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-body"
                  >
                    <Checkbox
                      checked={draft.scheduleIds.includes(entry.id)}
                      onCheckedChange={(checked) =>
                        onToggle(entry.id, checked === true)
                      }
                    />
                    <span>{entry.schedule.title}</span>
                    <Text
                      as="span"
                      variant="caption"
                      tone="muted"
                      className="tabular-nums"
                    >
                      {[whenOf(entry), entry.owner].filter(Boolean).join(' · ')}
                    </Text>
                    {entry.schedule.repeat && (
                      <Badge variant="outline" size="sm">
                        반복
                      </Badge>
                    )}
                    {other && (
                      <Text as="span" variant="caption" tone="amber">
                        {`지금 ${other.name.trim() || '이름 없는 챕터'}에 있어요. 고르면 옮겨요`}
                      </Text>
                    )}
                  </label>
                );
              })
            )}
          </fieldset>
        )}
      </div>
    </li>
  );
}

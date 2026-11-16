'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Checkbox,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Segmented,
  Switch,
  Text,
  TimePicker,
  toast,
} from '@dearby/design-system';
import {
  repeatSummary,
  scheduleChangeErrorMessage,
  WEEKDAY_LABELS,
  type Activity,
  type OccurrenceChange,
  type OccurrenceChangeInput,
  type Schedule,
  type ScheduleRepeat,
  type Weekday,
} from '@/entities/activity';
import { ConfirmDialog, EditSheet, Section } from '@/shared/ui';
import { fromPlace, toPlace, type DraftPlace } from '../lib/draft';
import {
  changeSummary,
  dayText,
  momentText,
  occurrenceRows,
  ruleDraftOf,
  ruleProblems,
  sameRule,
  savedSchedules,
  seoulToday,
  weekdayOf,
  type OccurrenceRow,
  type RuleDraft,
  type SavedSchedule,
} from '../lib/occurrences';
import type { ActivityForm } from '../model/useActivityForm';
import {
  PartialError,
  useScheduleChanges,
  type ScheduleChanges,
  type SplitPatch,
} from '../model/useScheduleChanges';
import { PlaceFields } from './inputs';

/** 처음에 보이는 회차 줄 수(더 있으면 "모두 보기") */
const FIRST_ROWS = 12;
const FREQUENCIES = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const;
const FREQUENCY_LABELS: Record<(typeof FREQUENCIES)[number], string> = {
  DAILY: '매일',
  WEEKLY: '매주',
  MONTHLY: '매월',
  YEARLY: '매년',
};
const UNITS: Record<(typeof FREQUENCIES)[number], string> = {
  DAILY: '일',
  WEEKLY: '주',
  MONTHLY: '개월',
  YEARLY: '년',
};
const ENDS = ['keep', 'until', 'count', 'none'] as const;
const END_LABELS: Record<(typeof ENDS)[number], string> = {
  keep: '원래 끝',
  until: '날짜까지',
  count: '횟수',
  none: '끝 없음',
};
const WEEKDAYS: Weekday[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

/** 시트 안 폼 제출: 시트는 활동 폼 밖(포털)이지만 React 이벤트는 위로 올라가므로 활동 폼까지 가지 않게 막는다 */
const submitOnly = (run: () => void) => (event: FormEvent) => {
  event.preventDefault();
  event.stopPropagation();
  run();
};

/**
 * 반복 회차와 보강(활동 편집 안의 절, 서버 "쉬는 날과 회차 예외"). 저장된 활동(서버 값)을 그리고, 바꾸면 바로 저장된다.
 * "이 일정만" 고치기 · 취소 · 되돌리기는 활동 본문과 상관없어 언제든 되고, "이 일정부터" 나누기 · 보강 일정 더하기는
 * 활동의 일정 목록을 바꾸므로 저장하지 않은 고친 내용이 있으면 막는다
 */
export function OccurrencesSection({
  activity,
  form,
}: {
  activity: Activity;
  form: ActivityForm;
}) {
  const changes = useScheduleChanges(activity, form);
  const saved = savedSchedules(activity);
  const repeating = saved.filter(
    ({ schedule }) => schedule.repeat && schedule.from,
  );
  const makeupable = saved.filter(
    ({ schedule }) =>
      !schedule.repeat && schedule.from && schedule.phase === 'ACTIVITY',
  );
  const today = seoulToday();
  const blocked = form.save.isPending
    ? '활동을 저장하는 중이에요'
    : form.dirty
      ? '저장하지 않은 고친 내용이 있어요. 먼저 활동을 저장해 주세요'
      : null;

  return (
    <Section title="반복 회차와 보강">
      <Text variant="caption" tone="muted" className="px-1">
        저장된 반복 일정의 앞으로 92일 안의 회차예요. 여기서 바꾸면 바로
        저장되고 활동 저장과는 따로예요. 회차를 취소하면 확정된 참가자에게
        알림이 가요
      </Text>
      {blocked && (
        <Text variant="caption" tone="amber" className="px-1">
          {`${blocked}. 그동안 "이 일정부터" 나누기와 보강 일정 더하기를 막아 두었어요`}
        </Text>
      )}
      {repeating.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          저장된 반복 일정이 없어요
        </Text>
      ) : (
        <ul className="flex flex-col gap-3">
          {repeating.map((item) => (
            <li key={item.schedule.id}>
              <RepeatCard
                item={item}
                today={today}
                changes={changes}
                blocked={blocked}
              />
            </li>
          ))}
        </ul>
      )}
      <MakeupList items={makeupable} changes={changes} />
    </Section>
  );
}

/** 반복 일정 하나: 머리(제목 · 규칙 · 보강 더하기)와 회차 줄 */
function RepeatCard({
  item,
  today,
  changes,
  blocked,
}: {
  item: SavedSchedule;
  today: string;
  changes: ScheduleChanges;
  blocked: string | null;
}) {
  const { schedule, scope } = item;
  const [all, setAll] = useState(false);
  const rows = occurrenceRows(schedule, today);
  const shown = all ? rows : rows.slice(0, FIRST_ROWS);
  const changed = (schedule.exceptions ?? []).filter((e) => !e.cancelled);
  const cancelled = (schedule.exceptions ?? []).filter((e) => e.cancelled);
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Text as="h3" variant="control">
            {schedule.title}
          </Text>
          <Text variant="caption" tone="muted" className="break-words">
            {[
              scope,
              `${dayText(schedule.from!.date)}부터`,
              repeatSummary(schedule.repeat!),
              changed.length > 0 && `바꾼 회차 ${changed.length}`,
              cancelled.length > 0 && `취소한 회차 ${cancelled.length}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </div>
        <MakeupSheet
          origin={schedule}
          date=""
          changes={changes}
          blocked={blocked}
          trigger={
            <Button type="button" variant="outline" size="sm" icon="add">
              보강 일정
            </Button>
          }
        />
      </div>
      {rows.length === 0 ? (
        <Text variant="body" tone="muted">
          앞으로 92일 안에 남은 회차가 없어요
        </Text>
      ) : (
        <ol
          aria-label={`${schedule.title} 회차`}
          className="flex flex-col divide-y divide-border"
        >
          {shown.map((row) => (
            <li key={row.date} className="py-2 first:pt-0 last:pb-0">
              <RowView
                row={row}
                schedule={schedule}
                changes={changes}
                blocked={blocked}
              />
            </li>
          ))}
        </ol>
      )}
      {rows.length > FIRST_ROWS && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          aria-expanded={all}
          onClick={() => setAll((v) => !v)}
        >
          {all ? '앞 회차만 보기' : `회차 모두 보기(${rows.length})`}
        </Button>
      )}
    </div>
  );
}

/** 회차 한 줄: 날짜 · 시각 · 표시(바뀜 · 취소)와 동작 */
function RowView({
  row,
  schedule,
  changes,
  blocked,
}: {
  row: OccurrenceRow;
  schedule: Schedule & { id: string };
  changes: ScheduleChanges;
  blocked: string | null;
}) {
  const day = dayText(row.date);
  const first = row.date === schedule.from?.date;
  if (row.kind === 'cancelled')
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="tabular-nums text-muted-foreground line-through">
          {day}
        </span>
        <Badge variant="destructive">취소</Badge>
        <span className="flex-1" />
        <RestoreConfirm
          schedule={schedule}
          date={row.date}
          cancelled
          changes={changes}
        />
        <MakeupSheet
          origin={schedule}
          date=""
          changes={changes}
          blocked={blocked}
          trigger={
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={`${day} 대신할 보강 일정 더하기`}
            >
              보강 더하기
            </Button>
          }
        />
      </div>
    );
  const { occurrence, change } = row;
  const title = occurrence.title ?? schedule.title;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="tabular-nums">
          {momentText(occurrence.from, occurrence.to)}
        </span>
        {occurrence.changed && <Badge variant="mint">바뀜</Badge>}
        {first && (
          <Text as="span" variant="caption" tone="muted">
            첫 회차
          </Text>
        )}
        <span className="flex-1" />
        <ChangeSheet
          schedule={schedule}
          date={row.date}
          current={change}
          changes={changes}
        />
        {change && (
          <RestoreConfirm
            schedule={schedule}
            date={row.date}
            cancelled={false}
            changes={changes}
          />
        )}
        <CancelConfirm
          schedule={schedule}
          date={row.date}
          title={title}
          changes={changes}
        />
        {!first && (
          <SplitSheet
            schedule={schedule}
            date={row.date}
            changes={changes}
            blocked={blocked}
          />
        )}
      </div>
      {change && changeSummary(change) && (
        <Text variant="caption" tone="muted" className="break-all">
          {`이 회차만: ${changeSummary(change)}`}
        </Text>
      )}
    </div>
  );
}

/** "이 일정만" 고치기: 제목 · 시각 · 장소 · 접속 링크. 비운 칸은 일정의 값을 쓴다 */
function ChangeSheet({
  schedule,
  date,
  current,
  changes,
}: {
  schedule: Schedule & { id: string };
  date: string;
  current: OccurrenceChange | null;
  changes: ScheduleChanges;
}) {
  const [open, setOpen] = useState(false);
  const day = dayText(date);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title={`${day} 이 일정만 고치기`}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${day} 이 일정만 고치기`}
        >
          고치기
        </Button>
      }
    >
      {open && (
        <ChangeForm
          schedule={schedule}
          date={date}
          current={current}
          changes={changes}
          onDone={() => setOpen(false)}
        />
      )}
    </EditSheet>
  );
}

function ChangeForm({
  schedule,
  date,
  current,
  changes,
  onDone,
}: {
  schedule: Schedule & { id: string };
  date: string;
  current: OccurrenceChange | null;
  changes: ScheduleChanges;
  onDone: () => void;
}) {
  const timed = Boolean(schedule.from?.time);
  const ended = timed && Boolean(schedule.to?.time);
  const [title, setTitle] = useState(current?.title ?? '');
  const [fromTime, setFromTime] = useState(current?.fromTime ?? '');
  const [toTime, setToTime] = useState(current?.toTime ?? '');
  const [placeOn, setPlaceOn] = useState(Boolean(current?.place));
  const [place, setPlace] = useState<DraftPlace>(() =>
    fromPlace(current?.place ?? schedule.place),
  );
  const [onlineUrl, setOnlineUrl] = useState(current?.onlineUrl ?? '');
  const placeValue = placeOn ? toPlace(place) : null;
  const input: OccurrenceChangeInput = {
    date,
    ...(title.trim() && { title: title.trim() }),
    ...(timed && fromTime && { fromTime }),
    ...(ended && toTime && { toTime }),
    ...(placeValue && { place: placeValue }),
    ...(onlineUrl.trim() && { onlineUrl: onlineUrl.trim() }),
  };
  const problems: string[] = [];
  if (Object.keys(input).length === 1)
    problems.push('바꿀 칸을 하나 넣어 주세요(모두 비우려면 "되돌리기")');
  const sameDay = !schedule.to || schedule.to.date === schedule.from?.date;
  const start = fromTime || schedule.from?.time;
  const end = toTime || schedule.to?.time;
  if (ended && sameDay && start && end && end < start)
    problems.push('끝 시각이 시작보다 앞서요');
  if (onlineUrl.trim() && !/^https:\/\/\S+$/.test(onlineUrl.trim()))
    problems.push('접속 링크는 https://로 시작해야 해요');
  if (placeValue && (placeValue.lat === null) !== (placeValue.lng === null))
    problems.push('위도 · 경도는 함께 넣어 주세요');
  const save = useMutation({
    mutationFn: () => changes.change(schedule.id, input),
    onSuccess: () => {
      toast('이 회차를 고쳤어요');
      onDone();
    },
  });
  return (
    <form
      onSubmit={submitOnly(() => {
        if (problems.length === 0 && !save.isPending) save.mutate();
      })}
      className="flex flex-col gap-4"
    >
      <Text variant="caption" tone="muted">
        비운 칸은 일정의 값을 써요. 날짜는 옮길 수 없어요(옮기려면 이 회차를
        취소하고 보강 일정을 더해 주세요). 고쳐도 알림은 가지 않아요
      </Text>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="occurrence-title">제목</FieldLabel>
          <Input
            id="occurrence-title"
            value={title}
            maxLength={100}
            placeholder={schedule.title}
            autoComplete="off"
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
      </FieldGroup>
      {timed && (
        <div className="flex flex-col gap-2">
          <TimeRow
            label="시작 시각"
            value={fromTime}
            fallback={schedule.from!.time!}
            onChange={setFromTime}
          />
          {ended && (
            <TimeRow
              label="끝 시각"
              value={toTime}
              fallback={schedule.to!.time!}
              onChange={setToTime}
            />
          )}
        </div>
      )}
      <label className="flex items-center gap-2 text-body">
        <Switch checked={placeOn} onCheckedChange={setPlaceOn} />이 회차만 장소
        바꾸기
      </label>
      {placeOn && <PlaceFields value={place} onChange={setPlace} />}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="occurrence-url">접속 링크</FieldLabel>
          <Input
            id="occurrence-url"
            type="url"
            inputMode="url"
            value={onlineUrl}
            placeholder={schedule.onlineUrl ?? 'https:// (선택)'}
            autoComplete="off"
            onChange={(e) => setOnlineUrl(e.target.value)}
          />
        </Field>
      </FieldGroup>
      <SheetFooter
        problems={problems}
        error={
          save.isError
            ? scheduleChangeErrorMessage(save.error, '고치지 못했어요')
            : null
        }
        pending={save.isPending}
        action="저장하기"
      />
    </form>
  );
}

/** 시각 한 칸: 비우면 일정의 시각("그대로") */
function TimeRow({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string;
  value: string;
  fallback: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Text as="span" variant="caption" tone="muted" className="w-16">
        {label}
      </Text>
      <TimePicker
        label={label}
        value={value || undefined}
        placeholder={`그대로 ${fallback}`}
        onChange={onChange}
        className="w-36"
      />
      {value && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${label} 그대로 두기`}
          onClick={() => onChange('')}
        >
          그대로
        </Button>
      )}
    </div>
  );
}

/** 시트 아래: 막는 까닭 · 서버 오류 · 확인 버튼 */
function SheetFooter({
  problems,
  error,
  pending,
  action,
  extra,
}: {
  problems: string[];
  error: string | null;
  pending: boolean;
  action: string;
  extra?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      {problems.length > 0 && (
        <Text variant="caption" tone="muted">
          {problems.join(' · ')}
        </Text>
      )}
      {error && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="whitespace-pre-line"
        >
          {error}
        </Text>
      )}
      {extra}
      <Button
        type="submit"
        size="lg"
        aria-disabled={problems.length > 0 || pending}
        className="aria-disabled:opacity-50"
      >
        {action}
      </Button>
    </div>
  );
}

/** "이 일정만" 취소: 확정된 참가자에게 알림이 간다 */
function CancelConfirm({
  schedule,
  date,
  title,
  changes,
}: {
  schedule: Schedule & { id: string };
  date: string;
  title: string;
  changes: ScheduleChanges;
}) {
  const [open, setOpen] = useState(false);
  const day = dayText(date);
  const cancel = useMutation({
    mutationFn: () => changes.change(schedule.id, { date, cancelled: true }),
    onSuccess: () => {
      toast(`${day} 회차를 취소했어요`);
      setOpen(false);
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) cancel.reset();
      }}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-destructive"
          aria-label={`${day} 이 일정만 취소`}
        >
          취소
        </Button>
      }
      title="이 일정만 취소"
      message={`${title} · ${day}\n확정된 참가자에게 취소 알림이 가요. 되돌리기로 다시 열 수 있어요`}
      action="취소하기"
      variant="destructive-fill"
      pending={cancel.isPending}
      error={
        cancel.isError
          ? scheduleChangeErrorMessage(cancel.error, '취소하지 못했어요')
          : null
      }
      onConfirm={() => cancel.mutate()}
    />
  );
}

/** 회차 예외 지우기: 바꾼 회차는 일정의 값으로, 취소한 회차는 다시 연다 */
function RestoreConfirm({
  schedule,
  date,
  cancelled,
  changes,
}: {
  schedule: Schedule & { id: string };
  date: string;
  cancelled: boolean;
  changes: ScheduleChanges;
}) {
  const [open, setOpen] = useState(false);
  const day = dayText(date);
  const restore = useMutation({
    mutationFn: () => changes.restore(schedule.id, date),
    onSuccess: () => {
      toast(`${day} 회차를 되돌렸어요`);
      setOpen(false);
    },
  });
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) restore.reset();
      }}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${day} 회차 되돌리기`}
        >
          되돌리기
        </Button>
      }
      title="회차 되돌리기"
      message={
        cancelled
          ? `${schedule.title} · ${day}\n취소를 풀어 이 회차를 다시 열어요(알림은 가지 않아요)`
          : `${schedule.title} · ${day}\n이 회차만 바꾼 값을 지우고 일정의 값으로 돌려요`
      }
      action="되돌리기"
      variant="default"
      pending={restore.isPending}
      error={
        restore.isError
          ? scheduleChangeErrorMessage(restore.error, '되돌리지 못했어요')
          : null
      }
      onConfirm={() => restore.mutate()}
    />
  );
}

/** "이 일정부터" 나누기: 이 회차부터 새 일정으로 나누고 새 일정의 규칙 · 시각을 바꾼다 */
function SplitSheet({
  schedule,
  date,
  changes,
  blocked,
}: {
  schedule: Schedule & { id: string };
  date: string;
  changes: ScheduleChanges;
  blocked: string | null;
}) {
  const [open, setOpen] = useState(false);
  const day = dayText(date);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title={`${day}부터 나누기`}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${day} 이 일정부터 나누기`}
        >
          이 일정부터
        </Button>
      }
    >
      {open && (
        <SplitForm
          schedule={schedule}
          date={date}
          changes={changes}
          blocked={blocked}
          onDone={() => setOpen(false)}
        />
      )}
    </EditSheet>
  );
}

function SplitForm({
  schedule,
  date,
  changes,
  blocked,
  onDone,
}: {
  schedule: Schedule & { id: string };
  date: string;
  changes: ScheduleChanges;
  blocked: string | null;
  onDone: () => void;
}) {
  const repeat = schedule.repeat as ScheduleRepeat;
  const timed = Boolean(schedule.from?.time);
  const ended = timed && Boolean(schedule.to?.time);
  const [rule, setRule] = useState<RuleDraft>(() => ruleDraftOf(repeat));
  const [fromTime, setFromTime] = useState('');
  const [toTime, setToTime] = useState('');
  /** 나눈 뒤 규칙 · 시각만 못 얹었으면 새 일정 id(다시 얹기) */
  const [retryId, setRetryId] = useState<string | null>(null);
  const patch: SplitPatch = {
    rule: sameRule(rule, repeat) ? null : rule,
    fromTime: timed && fromTime ? fromTime : null,
    toTime: ended && toTime ? toTime : null,
  };
  const problems = [
    ...(blocked && !retryId ? [blocked] : []),
    ...ruleProblems(rule, date),
  ];
  const start = fromTime || schedule.from?.time;
  const end = toTime || schedule.to?.time;
  const sameDay = !schedule.to || schedule.to.date === schedule.from?.date;
  if (ended && sameDay && start && end && end < start)
    problems.push('끝 시각이 시작보다 앞서요');
  const run = useMutation({
    mutationFn: () =>
      retryId
        ? changes.patch(retryId, patch)
        : changes.split(schedule.id, date, patch),
    onSuccess: () => {
      toast(retryId ? '새 일정을 고쳤어요' : `${dayText(date)}부터 나눴어요`);
      onDone();
    },
    onError: (error) => {
      if (error instanceof PartialError) setRetryId(error.scheduleId);
    },
  });
  const error = run.isError
    ? run.error instanceof PartialError
      ? `${run.error.message}: ${scheduleChangeErrorMessage(run.error.reason, '다시 시도해 주세요')}\n아래 값을 고쳐 다시 저장해 주세요`
      : scheduleChangeErrorMessage(run.error, '나누지 못했어요')
    : null;
  const unit = UNITS[rule.frequency];
  const startDay = weekdayOf(date);
  return (
    <form
      onSubmit={submitOnly(() => {
        if (problems.length === 0 && !run.isPending) run.mutate();
      })}
      className="flex flex-col gap-4"
    >
      <Text variant="caption" tone="muted">
        {`${dayText(date)}부터 새 일정으로 나눠요. 원래 일정은 그 전날까지예요. 건너뛸 날과 그날부터 바꾼 회차는 새 일정으로 가고, 원래 일정에 담긴 시간표 항목은 옮기지 않아요`}
      </Text>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-caption text-muted-foreground">
          {`새 일정의 반복 규칙(지금: ${repeatSummary(repeat)})`}
        </legend>
        <Segmented
          label="빈도"
          items={FREQUENCIES}
          value={rule.frequency}
          labels={FREQUENCY_LABELS}
          onChange={(frequency) =>
            setRule((r) => ({
              ...r,
              frequency,
              weekdays: frequency === 'WEEKLY' ? r.weekdays : [],
            }))
          }
        />
        <label className="flex items-center gap-2 text-body">
          <Input
            aria-label={`간격(몇 ${unit}마다)`}
            inputMode="numeric"
            value={rule.interval}
            onChange={(e) =>
              setRule((r) => ({ ...r, interval: e.target.value }))
            }
            className="h-11 w-20 rounded-md border border-border px-3"
          />
          {`${unit}마다`}
        </label>
        {rule.frequency === 'WEEKLY' && (
          <div
            role="group"
            aria-label="요일(비우면 나누는 날의 요일)"
            className="flex flex-wrap gap-3"
          >
            {WEEKDAYS.map((weekday) => (
              <label
                key={weekday}
                className="flex items-center gap-1.5 text-body"
              >
                <Checkbox
                  checked={rule.weekdays.includes(weekday)}
                  onCheckedChange={(on) =>
                    setRule((r) => ({
                      ...r,
                      weekdays:
                        on === true
                          ? [...r.weekdays, weekday]
                          : r.weekdays.filter((d) => d !== weekday),
                    }))
                  }
                />
                {WEEKDAY_LABELS[weekday]}
                {weekday === startDay && (
                  <span className="sr-only">(나누는 날의 요일)</span>
                )}
              </label>
            ))}
          </div>
        )}
        <Segmented
          label="끝"
          items={ENDS}
          value={rule.end}
          labels={END_LABELS}
          onChange={(end) => setRule((r) => ({ ...r, end }))}
        />
        {rule.end === 'until' && (
          <Input
            type="date"
            aria-label="끝나는 날(그날 포함)"
            value={rule.until}
            min={date}
            max="9999-12-31"
            onChange={(e) => setRule((r) => ({ ...r, until: e.target.value }))}
            className="h-11 w-auto min-w-40 rounded-md border border-border px-3"
          />
        )}
        {rule.end === 'count' && (
          <label className="flex items-center gap-2 text-body">
            <Input
              aria-label="회차 수(새 일정)"
              inputMode="numeric"
              value={rule.count}
              onChange={(e) =>
                setRule((r) => ({ ...r, count: e.target.value }))
              }
              className="h-11 w-24 rounded-md border border-border px-3"
            />
            회
          </label>
        )}
      </fieldset>
      {timed && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-caption text-muted-foreground">
            새 일정의 시각
          </legend>
          <TimeRow
            label="시작 시각"
            value={fromTime}
            fallback={schedule.from!.time!}
            onChange={setFromTime}
          />
          {ended && (
            <TimeRow
              label="끝 시각"
              value={toTime}
              fallback={schedule.to!.time!}
              onChange={setToTime}
            />
          )}
        </fieldset>
      )}
      <Text variant="caption" tone="muted">
        장소 · 접속 링크는 나눈 뒤 위 일정 목록에서 새 일정을 고쳐 저장해요
      </Text>
      <SheetFooter
        problems={problems}
        error={error}
        pending={run.isPending}
        action={retryId ? '새 일정 다시 저장하기' : '나누기'}
      />
    </form>
  );
}

/** 보강 일정 더하기: 반복 없는 일정을 원래 일정 바로 뒤에 더하고 보강으로 표시한다 */
function MakeupSheet({
  origin,
  date,
  changes,
  blocked,
  trigger,
}: {
  origin: Schedule & { id: string };
  date: string;
  changes: ScheduleChanges;
  blocked: string | null;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title="보강 일정 더하기"
      trigger={trigger}
    >
      {open && (
        <MakeupForm
          origin={origin}
          date={date}
          changes={changes}
          blocked={blocked}
          onDone={() => setOpen(false)}
        />
      )}
    </EditSheet>
  );
}

function MakeupForm({
  origin,
  date: initialDate,
  changes,
  blocked,
  onDone,
}: {
  origin: Schedule & { id: string };
  date: string;
  changes: ScheduleChanges;
  blocked: string | null;
  onDone: () => void;
}) {
  const [title, setTitle] = useState(`${origin.title} 보강`.slice(0, 100));
  const [date, setDate] = useState(initialDate);
  const [fromTime, setFromTime] = useState(origin.from?.time ?? '');
  const [toTime, setToTime] = useState(
    origin.to && origin.to.date === origin.from?.date
      ? (origin.to.time ?? '')
      : '',
  );
  const problems = [
    ...(blocked ? [blocked] : []),
    ...(title.trim() === '' ? ['제목을 넣어 주세요'] : []),
    ...(date === '' ? ['날짜를 넣어 주세요'] : []),
    ...(toTime && !fromTime ? ['끝 시각은 시작 시각과 함께 넣어 주세요'] : []),
    ...(fromTime && toTime && toTime < fromTime
      ? ['끝 시각이 시작보다 앞서요']
      : []),
  ];
  const add = useMutation({
    mutationFn: () =>
      changes.addMakeup(origin.id, { title, date, fromTime, toTime }),
    onSuccess: () => {
      toast('보강 일정을 더했어요');
      onDone();
    },
  });
  return (
    <form
      onSubmit={submitOnly(() => {
        if (problems.length === 0 && !add.isPending) add.mutate();
      })}
      className="flex flex-col gap-4"
    >
      <Text variant="caption" tone="muted">
        {`${origin.title}의 장소 · 접속 링크를 이어받는 일정을 하나 더하고 "보강"으로 표시해요. 활동이 바로 저장돼요`}
      </Text>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="makeup-title">제목</FieldLabel>
          <Input
            id="makeup-title"
            value={title}
            maxLength={100}
            autoComplete="off"
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="makeup-date">날짜</FieldLabel>
          <Input
            id="makeup-date"
            type="date"
            value={date}
            min="1000-01-01"
            max="9999-12-31"
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-2">
        <TimeRow
          label="시작 시각"
          value={fromTime}
          fallback="없음"
          onChange={setFromTime}
        />
        <TimeRow
          label="끝 시각"
          value={toTime}
          fallback="없음"
          onChange={setToTime}
        />
      </div>
      <SheetFooter
        problems={problems}
        error={
          add.isError
            ? add.error instanceof PartialError
              ? `${add.error.message}: ${scheduleChangeErrorMessage(add.error.reason, '')}`
              : scheduleChangeErrorMessage(add.error, '더하지 못했어요')
            : null
        }
        pending={add.isPending}
        action="더하기"
      />
    </form>
  );
}

/** 보강 표시: 반복이 아닌 활동 일정마다 켜고 끈다(바로 저장) */
function MakeupList({
  items,
  changes,
}: {
  items: SavedSchedule[];
  changes: ScheduleChanges;
}) {
  const toggle = useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) =>
      changes.toggleMakeup(id, on),
    onSuccess: (_, { on }) =>
      toast(on ? '보강으로 표시했어요' : '보강 표시를 뗐어요'),
  });
  if (items.length === 0) return null;
  return (
    <fieldset className="flex flex-col gap-2 rounded-md border border-border px-4 py-3">
      <legend className="px-1 text-caption text-muted-foreground">
        보강 표시(반복이 아닌 활동 일정, 켜면 바로 저장)
      </legend>
      <ul className="flex flex-col gap-1.5">
        {items.map(({ schedule, scope }) => (
          <li key={schedule.id}>
            <label className="flex flex-wrap items-center gap-2 text-body">
              <Switch
                checked={schedule.makeup ?? false}
                disabled={toggle.isPending}
                onCheckedChange={(on) => toggle.mutate({ id: schedule.id, on })}
              />
              <span>{schedule.title}</span>
              <span className="tabular-nums text-caption text-muted-foreground">
                {`${momentText(schedule.from!, schedule.to)} · ${scope}`}
              </span>
              {schedule.makeup && <Badge variant="mint">보강</Badge>}
            </label>
          </li>
        ))}
      </ul>
      {toggle.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {scheduleChangeErrorMessage(toggle.error, '바꾸지 못했어요')}
        </Text>
      )}
    </fieldset>
  );
}

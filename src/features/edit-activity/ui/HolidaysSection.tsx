'use client';

import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Checkbox,
  Input,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  getHolidayCandidates,
  scheduleChangeErrorMessage,
  useHolidays,
  useRefreshActivities,
  useUpdateHolidays,
  type HolidayCandidate,
  type Holidays,
} from '@/entities/activity';
import { focusRow, LoadError, Section } from '@/shared/ui';
import {
  coveredBy,
  HOLIDAY_MAX,
  HOLIDAY_NAME_MAX,
  holidayProblems,
  newHoliday,
  toDraftHoliday,
  toHolidayInput,
  type DraftHoliday,
} from '../lib/holidays';
import { dayText } from '../lib/occurrences';

/**
 * 쉬는 날(활동 편집 안의 절, 서버 "쉬는 날과 회차 예외"). 활동 저장과 따로 저장한다(서버 주소가 따로다).
 * 쉬는 날에는 모든 반복 일정이 회차를 내지 않는다. 반복이 아닌 일정은 그대로 두고 겹친다고 알린다
 */
export function HolidaysSection({ activityId }: { activityId: string }) {
  const holidays = useHolidays(activityId);
  return holidays.data ? (
    // 저장하면 응답으로 초안을 다시 만든다(새 쉬는 날이 id를 받는다)
    <HolidaysEditor
      key={JSON.stringify(holidays.data.holidays)}
      activityId={activityId}
      data={holidays.data}
    />
  ) : (
    <Section title="쉬는 날">
      {holidays.isError ? (
        <LoadError
          message={scheduleChangeErrorMessage(
            holidays.error,
            '쉬는 날을 불러오지 못했어요',
          )}
          onRetry={() => void holidays.refetch()}
        />
      ) : (
        <Skeleton className="h-16 w-full" />
      )}
    </Section>
  );
}

function HolidaysEditor({
  activityId,
  data,
}: {
  activityId: string;
  data: Holidays;
}) {
  const addId = useId();
  const [drafts, setDrafts] = useState(() => data.holidays.map(toDraftHoliday));
  const [candidates, setCandidates] = useState<HolidayCandidate[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const update = useUpdateHolidays(activityId);
  const refreshActivities = useRefreshActivities();
  const body = drafts.map(toHolidayInput);
  const changed =
    JSON.stringify(body) !==
    JSON.stringify(data.holidays.map(toDraftHoliday).map(toHolidayInput));
  const problems = holidayProblems(drafts);
  const full = drafts.length >= HOLIDAY_MAX;

  const save = useMutation({
    mutationFn: () => update(body),
    onSuccess: async () => {
      // 쉬는 날에 걸린 회차가 빠지거나 다시 나온다(활동 응답의 occurrences)
      await refreshActivities();
      toast('쉬는 날을 저장했어요');
    },
  });
  const load = useMutation({
    mutationFn: () => getHolidayCandidates(activityId),
    onSuccess: ({ items }) => {
      setCandidates(items);
      setPicked(
        items.filter((c) => !coveredBy(drafts, c.date)).map((c) => c.date),
      );
    },
  });

  const edit = (key: string, change: Partial<DraftHoliday>) =>
    setDrafts((prev) =>
      prev.map((d) => (d.key === key ? { ...d, ...change } : d)),
    );
  const add = () => {
    if (full) return;
    const holiday = newHoliday();
    setDrafts((prev) => [...prev, holiday]);
    focusRow(holiday.key, addId);
  };
  const remove = (index: number) => {
    const next = (drafts[index + 1] ?? drafts[index - 1])?.key ?? null;
    setDrafts((prev) => prev.filter((_, i) => i !== index));
    focusRow(next, addId);
  };
  const putPicked = () => {
    if (!candidates) return;
    const rows = candidates
      .filter((c) => picked.includes(c.date) && !coveredBy(drafts, c.date))
      .slice(0, HOLIDAY_MAX - drafts.length)
      .map((c) => newHoliday(c.date, c.name.slice(0, HOLIDAY_NAME_MAX)));
    // 날짜 순으로 끼워 넣는다(서버도 날짜 순으로 돌려준다)
    setDrafts((prev) =>
      [...prev, ...rows].sort((a, b) =>
        a.from === '' ? 1 : b.from === '' ? -1 : a.from < b.from ? -1 : 1,
      ),
    );
    setCandidates(null);
    if (rows[0]) focusRow(rows[0].key, addId);
  };

  return (
    <Section
      title="쉬는 날"
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={load.isPending || save.isPending}
            onClick={() => load.mutate()}
          >
            공휴일 불러오기
          </Button>
          <Button
            id={addId}
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            aria-disabled={full || save.isPending}
            className="aria-disabled:opacity-50"
            onClick={add}
          >
            쉬는 날
          </Button>
        </>
      }
    >
      <Text variant="caption" tone="muted" className="px-1">
        쉬는 날에는 모든 반복 일정이 회차를 내지 않아요. 반복이 아닌 일정은
        그대로 남아요. 저장하면 앞으로 92일 안에 새로 빠진 회차가 있을 때 확정된
        참가자에게 한 번 알려요
      </Text>
      {load.isError && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="px-1"
        >
          {scheduleChangeErrorMessage(
            load.error,
            '공휴일을 불러오지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      {candidates && (
        <fieldset className="flex flex-col gap-2 rounded-md border border-border px-4 py-3">
          <legend className="px-1 text-caption text-muted-foreground">
            공휴일 후보(활동 기간 안, 2026 · 2027년 목록)
          </legend>
          {candidates.length === 0 ? (
            <Text variant="body" tone="muted">
              활동 기간 안에 공휴일이 없어요
            </Text>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {candidates.map((c) => {
                const exists = coveredBy(drafts, c.date);
                return (
                  <li key={c.date}>
                    <label className="flex items-center gap-2 text-body">
                      <Checkbox
                        checked={exists || picked.includes(c.date)}
                        disabled={exists}
                        onCheckedChange={(on) =>
                          setPicked((prev) =>
                            on === true
                              ? [...prev, c.date]
                              : prev.filter((d) => d !== c.date),
                          )
                        }
                      />
                      <span className="tabular-nums">{dayText(c.date)}</span>
                      <span>{c.name}</span>
                      {exists && (
                        <span className="text-caption text-muted-foreground">
                          이미 있음
                        </span>
                      )}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex flex-wrap gap-2 self-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCandidates(null)}
            >
              닫기
            </Button>
            {candidates.length > 0 && (
              <Button
                type="button"
                size="sm"
                aria-disabled={picked.length === 0}
                className="aria-disabled:opacity-50"
                onClick={() => picked.length > 0 && putPicked()}
              >
                {`고른 ${picked.filter((d) => !coveredBy(drafts, d)).length}개 넣기`}
              </Button>
            )}
          </div>
          <Text variant="caption" tone="muted">
            넣은 뒤 저장해야 쉬는 날이 돼요. 나중에 정해진 임시 공휴일은 들어
            있지 않아요
          </Text>
        </fieldset>
      )}
      {drafts.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          쉬는 날이 없어요
        </Text>
      ) : (
        <ol className="flex flex-col gap-2">
          {drafts.map((draft, index) => {
            const name = `${index + 1}번 쉬는 날`;
            return (
              <li
                key={draft.key}
                data-row={draft.key}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-3"
              >
                <Input
                  type="date"
                  aria-label={`${name} 시작 날짜`}
                  value={draft.from}
                  min="1000-01-01"
                  max="9999-12-31"
                  onChange={(e) => edit(draft.key, { from: e.target.value })}
                  className="h-11 w-auto min-w-40 rounded-md border border-border px-3"
                />
                <span aria-hidden className="text-muted-foreground">
                  ~
                </span>
                <Input
                  type="date"
                  aria-label={`${name} 끝 날짜(하루면 비움)`}
                  value={draft.to}
                  min={draft.from || '1000-01-01'}
                  max="9999-12-31"
                  onChange={(e) => edit(draft.key, { to: e.target.value })}
                  className="h-11 w-auto min-w-40 rounded-md border border-border px-3"
                />
                <Input
                  aria-label={`${name} 이름`}
                  value={draft.name}
                  placeholder="이름 (추석 연휴, 선택)"
                  maxLength={HOLIDAY_NAME_MAX}
                  autoComplete="off"
                  onChange={(e) => edit(draft.key, { name: e.target.value })}
                  className="h-11 min-w-40 flex-1 rounded-md border border-border px-3"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  aria-label={`${name} 빼기`}
                  onClick={() => remove(index)}
                >
                  빼기
                </Button>
              </li>
            );
          })}
        </ol>
      )}
      {data.overlaps.length > 0 && (
        <div className="flex flex-col gap-1 rounded-md border border-amber px-4 py-3">
          <Text as="h3" variant="caption" tone="amber">
            쉬는 날과 겹치는 반복이 아닌 일정(그대로 남아요)
          </Text>
          <ul className="flex flex-col gap-0.5">
            {data.overlaps.map((overlap) => {
              const holiday = data.holidays.find(
                (h) => h.id === overlap.holidayId,
              );
              return (
                <li
                  key={`${overlap.scheduleId}-${overlap.holidayId}`}
                  className="text-body"
                >
                  {`${overlap.title} · ${dayText(overlap.date)}`}
                  {holiday?.name && (
                    <span className="text-muted-foreground">
                      {` (${holiday.name})`}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {problems.length > 0 && (
          <Text variant="caption" tone="muted">
            {problems.join(' · ')}
          </Text>
        )}
        {save.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {scheduleChangeErrorMessage(
              save.error,
              '저장하지 못했어요. 다시 시도해 주세요',
            )}
          </Text>
        )}
        <Button
          type="button"
          aria-disabled={!changed || problems.length > 0 || save.isPending}
          className="aria-disabled:opacity-50"
          onClick={() => {
            if (changed && problems.length === 0 && !save.isPending)
              save.mutate();
          }}
        >
          쉬는 날 저장하기
        </Button>
      </div>
    </Section>
  );
}

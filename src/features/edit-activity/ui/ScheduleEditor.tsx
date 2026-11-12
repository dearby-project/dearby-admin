import { useId, useRef, useState } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Text,
} from '@dearby/design-system';
import {
  PHASE_LABELS,
  repeatSummary,
  STATUS_KIND_LABELS,
  type SchedulePhase,
  type StatusOptionKind,
} from '@/entities/activity';
import { ConfirmDialog } from '@/shared/ui';
import {
  neighborKey,
  resolvedSchedules,
  type DraftSchedule,
  type DraftTrackSchedule,
} from '../lib/draft';
import { OPTION_MAX, type ActivityForm } from '../model/useActivityForm';
import { DateTimeInputs, focusRow, RowActions, Section } from './inputs';

const PHASES = ['SELECTION', 'ACTIVITY'] as const satisfies SchedulePhase[];
const KINDS = [
  'PASSED',
  'FAILED',
  'OTHER',
] as const satisfies StatusOptionKind[];
const ADD = '__add__';

/** "12월 1일 (화) 10:00"처럼. 글자 날짜면 그 글자 */
function when(schedule: DraftSchedule) {
  if (schedule.undated) return schedule.dateLabel || '날짜 미정';
  if (!schedule.from.date) return '날짜 없음';
  const date = new Date(`${schedule.from.date}T00:00:00Z`);
  const text = new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
    timeZone: 'UTC',
  }).format(date);
  return schedule.from.time ? `${text} ${schedule.from.time}` : text;
}

/**
 * 일정 편집기(시안 "어드민 일정 편집기"의 목록 판): 위의 보기 전환(기본 · 항목마다)으로 기본 일정과 항목 일정을 오가며 고친다.
 * 항목 보기에서는 일정마다 대신할 기본 일정(없으면 기본 일정에 더한다)을 고르고, 그 항목을 고르면 보일 일정을 아래에 미리 보인다
 */
export function ScheduleEditor({ form }: { form: ActivityForm }) {
  const { draft, view, viewTrack, schedules } = form;
  const id = useId();
  /** 대신하는 항목 일정이 있는 기본 일정을 빼기 전에 묻는다 */
  const [removing, setRemoving] = useState<{
    schedule: DraftSchedule;
    count: number;
    /** 닫는 동안에도 글이 남게 open을 따로 둔다 */
    open: boolean;
  } | null>(null);
  /** 물은 대화상자를 닫은 뒤의 초점: 그만두면 누른 빼기 버튼, 빼면 이웃 줄 */
  const afterRemoving = useRef(() => {});
  const tracks = draft.groups.flatMap((group) =>
    group.tracks.map((track) => ({ group, track })),
  );
  const viewValue = view.kind === 'base' ? 'base' : view.key;
  const labels = Object.fromEntries([
    ['base', '기본'],
    ...tracks.map(({ group, track }) => [
      track.key,
      `${group.name.trim() || '묶음'} · ${track.name.trim() || '항목'}`,
    ]),
  ]);
  const list: DraftSchedule[] = viewTrack
    ? viewTrack.schedules
    : draft.schedules;
  const preview = viewTrack ? resolvedSchedules(draft, viewTrack) : [];

  const add = (phase: SchedulePhase) =>
    focusRow(schedules.add(phase), `${id}-${phase}`);
  const remove = (key: string) => {
    const next = schedules.remove(key);
    return () => focusRow(next, `${id}-SELECTION`);
  };

  return (
    <Section
      title="일정"
      actions={
        <>
          <Button
            id={`${id}-SELECTION`}
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            onClick={() => add('SELECTION')}
          >
            선발 과정
          </Button>
          <Button
            id={`${id}-ACTIVITY`}
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            onClick={() => add('ACTIVITY')}
          >
            활동 일정
          </Button>
        </>
      }
    >
      {tracks.length > 0 && (
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <Segmented
            label="일정 보기"
            items={['base', ...tracks.map(({ track }) => track.key)]}
            value={viewValue}
            labels={labels}
            onChange={(value) =>
              form.setView(
                value === 'base'
                  ? { kind: 'base' }
                  : { kind: 'track', key: value },
              )
            }
            className="w-max min-w-full"
          />
        </div>
      )}
      {viewTrack && (
        <Text variant="caption" tone="muted" className="px-1">
          이 항목을 고른 사람에게만 보이는 일정이에요. 기본 일정을 대신하거나
          기본 일정 뒤에 더해요
        </Text>
      )}
      {list.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          {viewTrack ? '이 항목만의 일정이 없어요' : '기본 일정이 없어요'}
        </Text>
      ) : (
        <ol className="flex flex-col gap-3">
          {list.map((schedule, index) => (
            <li key={schedule.key} data-row={schedule.key}>
              <ScheduleRow
                schedule={schedule}
                index={index}
                base={viewTrack ? draft.schedules : undefined}
                last={index === list.length - 1}
                form={form}
                onRemove={(back) => {
                  const count = viewTrack
                    ? 0
                    : schedules.replacedBy(schedule.key);
                  if (count === 0) return remove(schedule.key)();
                  afterRemoving.current = () => back.focus();
                  setRemoving({ schedule, count, open: true });
                }}
              />
            </li>
          ))}
        </ol>
      )}
      {viewTrack && (
        <div className="flex flex-col gap-2 rounded-md border border-border px-4 py-3">
          <Text variant="caption" tone="muted">
            고르면 보이는 일정: {labels[viewTrack.key]}
          </Text>
          {preview.length === 0 ? (
            <Text variant="body" tone="muted">
              일정이 없어요
            </Text>
          ) : (
            // 앱처럼 선발 과정 · 활동 일정으로 묶고 그 안은 해석 순서대로(서버 "해석 규칙" 6)
            PHASES.map((phase) => {
              const items = preview.filter((s) => s.phase === phase);
              return (
                items.length > 0 && (
                  <div key={phase} className="flex flex-col gap-1">
                    <Text as="h3" variant="caption" tone="muted">
                      {PHASE_LABELS[phase]}
                    </Text>
                    <ol className="flex flex-col gap-1">
                      {items.map((schedule) => (
                        <li
                          key={schedule.key}
                          className="flex flex-wrap gap-x-2 text-body"
                        >
                          <span
                            className={
                              schedule.fromTrack ? 'font-semibold' : undefined
                            }
                          >
                            {schedule.title || '제목 없음'}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {when(schedule)}
                          </span>
                          {schedule.fromTrack && (
                            <span className="sr-only">(이 항목의 일정)</span>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                )
              );
            })
          )}
        </div>
      )}
      <ConfirmDialog
        open={removing?.open ?? false}
        onOpenChange={(open) =>
          !open && setRemoving((r) => r && { ...r, open: false })
        }
        onCloseFocus={() => afterRemoving.current()}
        title="기본 일정 빼기"
        message={
          removing
            ? `${removing.schedule.title.trim() || '제목 없는 일정'}\n이 일정을 대신하던 항목 일정 ${removing.count}개는 그 항목의 일정 끝에 더하는 일정이 돼요`
            : ''
        }
        action="빼기"
        variant="destructive-fill"
        onConfirm={() => {
          if (removing) afterRemoving.current = remove(removing.schedule.key);
          setRemoving((r) => r && { ...r, open: false });
        }}
      />
    </Section>
  );
}

/** 일정 한 줄: 묶음 · 제목 · 날짜(또는 날짜 미정 글자) · 끝 · 상태 선택지, 항목 일정이면 대신할 기본 일정 */
function ScheduleRow({
  schedule,
  index,
  base,
  last,
  form,
  onRemove,
}: {
  schedule: DraftSchedule;
  index: number;
  /** 항목 일정이면 기본 일정 목록(대신할 일정 고르기) */
  base?: DraftSchedule[];
  last: boolean;
  form: ActivityForm;
  onRemove: (button: HTMLElement) => void;
}) {
  const { key } = schedule;
  const update = (mutate: (schedule: DraftSchedule) => void) =>
    form.schedules.update(key, mutate);
  // 제목이 같거나 비어도 화면 읽기에서 줄이 갈리게 순번을 붙인다
  const name = `${index + 1}번 일정 ${schedule.title.trim()}`.trim();
  const replaces = (schedule as DraftTrackSchedule).replaces ?? null;
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={schedule.phase}
          onValueChange={(value) =>
            update((s) => {
              s.phase = value as SchedulePhase;
            })
          }
        >
          <SelectTrigger aria-label={`${name} 묶음`} className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PHASES.map((phase) => (
              <SelectItem key={phase} value={phase}>
                {PHASE_LABELS[phase]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          aria-label={`${index + 1}번 일정 제목`}
          value={schedule.title}
          placeholder="제목 (면접, 합격자 발표)"
          maxLength={100}
          autoComplete="off"
          onChange={(e) =>
            update((s) => {
              s.title = e.target.value;
            })
          }
          className="h-11 min-w-48 flex-1 rounded-md border border-border px-3"
        />
        <RowActions
          name={name}
          first={index === 0}
          last={last}
          onUp={() => form.schedules.move(key, -1)}
          onDown={() => form.schedules.move(key, 1)}
          onRemove={onRemove}
        />
      </div>
      {base && (
        <div className="flex flex-wrap items-center gap-2">
          <Text variant="caption" tone="muted" aria-hidden>
            대신할 기본 일정
          </Text>
          <Select
            value={replaces ?? ADD}
            onValueChange={(value) =>
              update((s) => {
                (s as DraftTrackSchedule).replaces =
                  value === ADD ? null : value;
              })
            }
          >
            <SelectTrigger
              aria-label={`${name} 대신할 기본 일정`}
              className="w-64"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ADD}>없음 (기본 일정 뒤에 더하기)</SelectItem>
              {base.map((item, i) => (
                <SelectItem key={item.key} value={item.key}>
                  {`${i + 1}. ${item.title.trim() || '제목 없는 일정'}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-body">
          <Switch
            aria-label={`${name} 날짜 미정`}
            checked={schedule.undated}
            onCheckedChange={(checked) =>
              update((s) => {
                s.undated = checked;
              })
            }
          />
          날짜 미정
        </label>
        {schedule.undated ? (
          <Input
            aria-label={`${name} 글자 날짜`}
            value={schedule.dateLabel}
            placeholder="12월 중"
            maxLength={30}
            autoComplete="off"
            onChange={(e) =>
              update((s) => {
                s.dateLabel = e.target.value;
              })
            }
            className="h-11 w-40 rounded-md border border-border px-3"
          />
        ) : (
          <div className="flex flex-col gap-2">
            <DateTimeInputs
              label={`${name} 시작`}
              value={schedule.from}
              onChange={(from) => form.schedules.setFrom(key, from)}
            />
            {schedule.from.date !== '' && (
              <DateTimeInputs
                label={`${name} 끝`}
                value={schedule.to}
                onChange={(to) =>
                  update((s) => {
                    s.to = to;
                  })
                }
              />
            )}
          </div>
        )}
      </div>
      <Extras schedule={schedule} />
      {schedule.phase === 'SELECTION' && (
        <StatusOptions schedule={schedule} name={name} form={form} />
      )}
    </div>
  );
}

/** 반복 · 장소 · 온라인 링크: 이 화면이 고치지 않는 칸이라 읽기만 한다(저장하면 그대로 다시 보낸다) */
function Extras({ schedule }: { schedule: DraftSchedule }) {
  const place = schedule.place
    ? [schedule.place.name, schedule.place.short ?? schedule.place.address]
        .filter(Boolean)
        .join(' ')
    : '';
  const items = [
    schedule.repeat && `반복 ${repeatSummary(schedule.repeat)}`,
    place && `장소 ${place}`,
    schedule.onlineUrl && `링크 ${schedule.onlineUrl}`,
  ].filter(Boolean);
  if (items.length === 0) return null;
  return (
    <Text variant="caption" tone="muted" className="break-all">
      {items.join(' · ')}
    </Text>
  );
}

/** 선발 단계의 상태 선택지(사용자가 남기는 결과). 통과 · 탈락은 하나씩까지, 그 밖은 여러 개 */
function StatusOptions({
  schedule,
  name,
  form,
}: {
  schedule: DraftSchedule;
  name: string;
  form: ActivityForm;
}) {
  const addId = useId();
  const update = (mutate: (schedule: DraftSchedule) => void) =>
    form.schedules.update(schedule.key, mutate);
  const has = (kind: StatusOptionKind) =>
    schedule.options.some((option) => option.kind === kind);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="caption" tone="muted" className="flex-1">
          결과 묻기 상태{' '}
          {schedule.options.length === 0 && '(넣지 않으면 결과를 묻지 않아요)'}
        </Text>
        <Button
          id={addId}
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          aria-label={`${name}에 상태 더하기`}
          aria-disabled={schedule.options.length >= OPTION_MAX}
          className="aria-disabled:opacity-50"
          onClick={() => {
            const key = form.schedules.addOption(schedule.key);
            if (key) focusRow(key, addId);
          }}
        >
          상태
        </Button>
      </div>
      {schedule.options.length > 0 && (
        <FieldGroup>
          {schedule.options.map((option, index) => (
            <Field
              key={option.key}
              data-row={option.key}
              className="flex-row items-center gap-2"
            >
              <FieldLabel className="sr-only" htmlFor={option.key}>
                {`${name} 상태 ${index + 1}`}
              </FieldLabel>
              <Select
                value={option.kind}
                onValueChange={(value) =>
                  update((s) => {
                    s.options[index].kind = value as StatusOptionKind;
                  })
                }
              >
                <SelectTrigger
                  aria-label={`${name} 상태 ${index + 1} 종류`}
                  className="w-28 shrink-0"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KINDS.map((kind) => (
                    <SelectItem
                      key={kind}
                      value={kind}
                      disabled={
                        kind !== 'OTHER' && kind !== option.kind && has(kind)
                      }
                    >
                      {STATUS_KIND_LABELS[kind]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                id={option.key}
                value={option.label}
                placeholder="이름 (예비 합격)"
                maxLength={20}
                autoComplete="off"
                onChange={(e) =>
                  update((s) => {
                    s.options[index].label = e.target.value;
                  })
                }
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 text-destructive"
                aria-label={`${name} 상태 ${index + 1} 빼기`}
                onClick={() => {
                  focusRow(neighborKey(schedule.options, index), addId);
                  update((s) => void s.options.splice(index, 1));
                }}
              >
                빼기
              </Button>
            </Field>
          ))}
        </FieldGroup>
      )}
    </div>
  );
}

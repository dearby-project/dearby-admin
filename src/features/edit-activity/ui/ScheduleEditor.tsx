import { useId } from 'react';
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
  STATUS_KIND_LABELS,
  type SchedulePhase,
  type StatusOptionKind,
} from '@/entities/activity';
import {
  move,
  newKey,
  resolvedSchedules,
  type DraftSchedule,
  type DraftTrackSchedule,
} from '../lib/draft';
import type { ActivityForm } from '../model/useActivityForm';
import { DateTimeInputs, RowActions, Section } from './inputs';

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
  const { draft, edit, view, viewTrack } = form;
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

  /** 지금 보기의 일정 목록을 고친다 */
  const editList = (mutate: (schedules: DraftSchedule[]) => void) =>
    edit((d) => {
      if (!viewTrack) return mutate(d.schedules);
      const track = d.groups
        .flatMap((g) => g.tracks)
        .find((t) => t.key === viewTrack.key);
      if (track) mutate(track.schedules);
    });

  return (
    <Section
      title="일정"
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            onClick={() => form.schedules.add('SELECTION')}
          >
            선발 과정
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            onClick={() => form.schedules.add('ACTIVITY')}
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
            <li key={schedule.key}>
              <ScheduleRow
                schedule={schedule}
                base={viewTrack ? draft.schedules : undefined}
                first={index === 0}
                last={index === list.length - 1}
                onChange={(mutate) =>
                  editList((schedules) => mutate(schedules[index]))
                }
                onMove={(d) =>
                  editList((schedules) => move(schedules, index, d))
                }
                onRemove={() =>
                  viewTrack
                    ? editList((schedules) => void schedules.splice(index, 1))
                    : form.schedules.removeBase(schedule.key)
                }
              />
            </li>
          ))}
        </ol>
      )}
      {viewTrack && (
        <div className="flex flex-col gap-2 rounded-md bg-muted px-4 py-3">
          <Text variant="caption" tone="muted">
            {labels[viewTrack.key]}을 고르면 보이는 일정
          </Text>
          {resolvedSchedules(draft, viewTrack).length === 0 ? (
            <Text variant="body" tone="muted">
              일정이 없어요
            </Text>
          ) : (
            <ol className="flex flex-col gap-1">
              {resolvedSchedules(draft, viewTrack).map((schedule) => (
                <li
                  key={schedule.key}
                  className="flex flex-wrap gap-x-2 text-body"
                >
                  <span className="text-muted-foreground">
                    {PHASE_LABELS[schedule.phase]}
                  </span>
                  <span
                    className={schedule.fromTrack ? 'font-semibold' : undefined}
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
          )}
        </div>
      )}
    </Section>
  );
}

/** 일정 한 줄: 묶음 · 제목 · 날짜(또는 날짜 미정 글자) · 끝 · 상태 선택지, 항목 일정이면 대신할 기본 일정 */
function ScheduleRow({
  schedule,
  base,
  first,
  last,
  onChange,
  onMove,
  onRemove,
}: {
  schedule: DraftSchedule;
  /** 항목 일정이면 기본 일정 목록(대신할 일정 고르기) */
  base?: DraftSchedule[];
  first: boolean;
  last: boolean;
  onChange: (mutate: (schedule: DraftSchedule) => void) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const name = `${schedule.title.trim() || '제목 없는'} 일정`;
  const replaces = (schedule as DraftTrackSchedule).replaces ?? null;
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={schedule.phase}
          onValueChange={(value) =>
            onChange((s) => {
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
          aria-label="일정 제목"
          value={schedule.title}
          placeholder="제목 (면접, 합격자 발표)"
          maxLength={100}
          autoComplete="off"
          onChange={(e) =>
            onChange((s) => {
              s.title = e.target.value;
            })
          }
          className="h-11 min-w-48 flex-1 rounded-md bg-muted px-3"
        />
        <RowActions
          name={name}
          first={first}
          last={last}
          onUp={() => onMove(-1)}
          onDown={() => onMove(1)}
          onRemove={onRemove}
        />
      </div>
      {base && (
        <div className="flex flex-wrap items-center gap-2">
          <Text variant="caption" tone="muted" id={`${id}-replaces`}>
            대신할 기본 일정
          </Text>
          <Select
            value={replaces ?? ADD}
            onValueChange={(value) =>
              onChange((s) => {
                (s as DraftTrackSchedule).replaces =
                  value === ADD ? null : value;
              })
            }
          >
            <SelectTrigger aria-labelledby={`${id}-replaces`} className="w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ADD}>없음 (기본 일정 뒤에 더하기)</SelectItem>
              {base.map((item, index) => (
                <SelectItem key={item.key} value={item.key}>
                  {`${index + 1}. ${item.title.trim() || '제목 없는 일정'}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-body">
          <Switch
            checked={schedule.undated}
            onCheckedChange={(checked) =>
              onChange((s) => {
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
              onChange((s) => {
                s.dateLabel = e.target.value;
              })
            }
            className="h-11 w-40 rounded-md bg-muted px-3"
          />
        ) : (
          <div className="flex flex-col gap-2">
            <DateTimeInputs
              label={`${name} 시작`}
              value={schedule.from}
              onChange={(from) =>
                onChange((s) => {
                  s.from = from;
                })
              }
            />
            {schedule.from.date !== '' && (
              <DateTimeInputs
                label={`${name} 끝`}
                value={schedule.to}
                onChange={(to) =>
                  onChange((s) => {
                    s.to = to;
                  })
                }
              />
            )}
          </div>
        )}
      </div>
      {schedule.phase === 'SELECTION' && (
        <StatusOptions schedule={schedule} name={name} onChange={onChange} />
      )}
    </div>
  );
}

/** 선발 단계의 상태 선택지(사용자가 남기는 결과). 통과 · 탈락은 하나씩까지, 그 밖은 여러 개 */
function StatusOptions({
  schedule,
  name,
  onChange,
}: {
  schedule: DraftSchedule;
  name: string;
  onChange: (mutate: (schedule: DraftSchedule) => void) => void;
}) {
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
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          aria-label={`${name}에 상태 더하기`}
          aria-disabled={schedule.options.length >= 10}
          className="aria-disabled:opacity-50"
          onClick={() =>
            schedule.options.length < 10 &&
            onChange((s) => {
              const kind: StatusOptionKind = !has('PASSED')
                ? 'PASSED'
                : !has('FAILED')
                  ? 'FAILED'
                  : 'OTHER';
              s.options.push({
                key: newKey(),
                kind,
                label:
                  kind === 'PASSED'
                    ? '합격'
                    : kind === 'FAILED'
                      ? '불합격'
                      : '',
              });
            })
          }
        >
          상태
        </Button>
      </div>
      {schedule.options.length > 0 && (
        <FieldGroup>
          {schedule.options.map((option, index) => (
            <Field key={option.key} className="flex-row items-center gap-2">
              <FieldLabel className="sr-only" htmlFor={option.key}>
                {`${name} 상태 ${index + 1}`}
              </FieldLabel>
              <Select
                value={option.kind}
                onValueChange={(value) =>
                  onChange((s) => {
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
                  onChange((s) => {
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
                aria-label={`${name} 상태 ${option.label || index + 1} 빼기`}
                onClick={() => onChange((s) => void s.options.splice(index, 1))}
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

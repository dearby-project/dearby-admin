import { useId, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Checkbox,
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
  STAGE_ROLE_LABELS,
  STATUS_KIND_LABELS,
  TRACK_GROUP_MODE_LABELS,
  type Schedule,
  type SchedulePhase,
  type StageRole,
  type StatusOptionKind,
} from '@/entities/activity';
import { ConfirmDialog } from '@/shared/ui';
import {
  neighborKey,
  resolvedSchedules,
  type DraftSchedule,
} from '../lib/draft';
import {
  canAttach,
  liveTrackKeys,
  scheduleGroupLabel,
} from '../lib/schedule-rules';
import { OPTION_MAX, type ActivityForm } from '../model/useActivityForm';
import {
  DateTimeInputs,
  focusRow,
  focusSoon,
  RowActions,
  Section,
  SectionError,
} from './inputs';

const PHASES = ['SELECTION', 'ACTIVITY'] as const satisfies SchedulePhase[];
const ROLES = ['STEP', 'ANNOUNCEMENT'] as const satisfies StageRole[];
const NO_STAGE = '__none__';
const KINDS = [
  'PASSED',
  'FAILED',
  'OTHER',
] as const satisfies StatusOptionKind[];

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
 * 항목 일정은 기본 일정에 더해진다(서버 "일정그룹": 대신하는 일정은 없앴다). 항목 보기에서는 그 항목을 고르면 보일 일정을 아래에 미리 보인다.
 * 여러 항목을 붙인 일정그룹도 보기 하나로 두고, 그 보기에서 붙일 항목을 고른다
 */
export function ScheduleEditor({
  form,
  error,
}: {
  form: ActivityForm;
  error: string | null;
}) {
  const { draft, view, viewTrack, viewGroup, schedules } = form;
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
    ...draft.scheduleGroups.map((group) => [
      group.key,
      `일정그룹 · ${scheduleGroupLabel(draft, group.trackKeys)}`,
    ]),
  ]);
  const list: DraftSchedule[] = viewTrack
    ? viewTrack.schedules
    : viewGroup
      ? viewGroup.schedules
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon="add"
            aria-disabled={tracks.length < 2}
            className="aria-disabled:opacity-50"
            onClick={() => {
              if (tracks.length < 2) return;
              form.scheduleGroups.add();
              focusSoon('[aria-label="일정 보기"] [aria-checked="true"]');
            }}
          >
            일정그룹
          </Button>
        </>
      }
    >
      {tracks.length > 0 && (
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <Segmented
            label="일정 보기"
            items={[
              'base',
              ...tracks.map(({ track }) => track.key),
              ...draft.scheduleGroups.map((group) => group.key),
            ]}
            value={viewValue}
            labels={labels}
            onChange={(value) =>
              form.setView(
                value === 'base'
                  ? { kind: 'base' }
                  : draft.scheduleGroups.some((g) => g.key === value)
                    ? { kind: 'group', key: value }
                    : { kind: 'track', key: value },
              )
            }
            className="w-max min-w-full"
          />
        </div>
      )}
      {viewTrack && (
        <Text variant="caption" tone="muted" className="px-1">
          이 항목을 고른 사람에게만 보이는 일정이에요. 기본 일정에 더해요
        </Text>
      )}
      {viewGroup && (
        <ScheduleGroupTracks form={form} groupKey={viewGroup.key} />
      )}
      {list.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          {viewTrack
            ? '이 항목만의 일정이 없어요'
            : viewGroup
              ? '이 일정그룹의 일정이 없어요'
              : '기본 일정이 없어요'}
        </Text>
      ) : (
        <ol className="flex flex-col gap-3">
          {list.map((schedule, index) => (
            <li key={schedule.key} data-row={schedule.key}>
              <ScheduleRow
                schedule={schedule}
                index={index}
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
      <SectionError message={error} />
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

/** 일정 한 줄: 묶음 · 제목 · 날짜(또는 날짜 미정 글자) · 끝 · 상태 선택지 */
function ScheduleRow({
  schedule,
  index,
  last,
  form,
  onRemove,
}: {
  schedule: DraftSchedule;
  index: number;
  last: boolean;
  form: ActivityForm;
  onRemove: (button: HTMLElement) => void;
}) {
  const { key } = schedule;
  const update = (mutate: (schedule: DraftSchedule) => void) =>
    form.schedules.update(key, mutate);
  // 제목이 같거나 비어도 화면 읽기에서 줄이 갈리게 순번을 붙인다
  const name = `${index + 1}번 일정 ${schedule.title.trim()}`.trim();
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
      <Extras schedule={schedule} saved={form.savedSchedule(schedule.id)} />
      {schedule.phase === 'SELECTION' && form.draft.stages.length > 0 && (
        <StagePicker schedule={schedule} name={name} form={form} />
      )}
      {schedule.phase === 'SELECTION' && (
        <StatusOptions schedule={schedule} name={name} form={form} />
      )}
    </div>
  );
}

/**
 * 반복 · 장소 · 온라인 링크: 이 화면이 고치지 않는 칸이라 읽기만 한다(저장하면 그대로 다시 보낸다).
 * 저장된 일정의 보강 표시와 바꾸거나 취소한 회차 수도 보인다(아래 "반복 회차와 보강"에서 따로 바꾼다)
 */
function Extras({
  schedule,
  saved,
}: {
  schedule: DraftSchedule;
  saved: Schedule | undefined;
}) {
  const exceptions = saved?.exceptions ?? [];
  const cancelled = exceptions.filter((e) => e.cancelled).length;
  const changed = exceptions.length - cancelled;
  const place = schedule.place
    ? [schedule.place.name, schedule.place.short ?? schedule.place.address]
        .filter(Boolean)
        .join(' ')
    : '';
  const items = [
    schedule.repeat && `반복 ${repeatSummary(schedule.repeat)}`,
    place && `장소 ${place}`,
    schedule.onlineUrl && `링크 ${schedule.onlineUrl}`,
    schedule.repeat && changed > 0 && `바꾼 회차 ${changed}`,
    schedule.repeat && cancelled > 0 && `취소한 회차 ${cancelled}`,
  ].filter(Boolean);
  if (items.length === 0 && !saved?.makeup) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {saved?.makeup && <Badge variant="mint">보강</Badge>}
      {items.length > 0 && (
        <Text variant="caption" tone="muted" className="break-all">
          {items.join(' · ')}
        </Text>
      )}
    </div>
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

/** 선발 과정 일정이 가리키는 단계와 역할(단계를 적은 활동에서만) */
function StagePicker({
  schedule,
  name,
  form,
}: {
  schedule: DraftSchedule;
  name: string;
  form: ActivityForm;
}) {
  const { stages } = form.draft;
  const current = stages.find((stage) => stage.key === schedule.stage?.key);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Text variant="caption" tone="muted" aria-hidden>
        선발 단계
      </Text>
      <Select
        value={current?.key ?? NO_STAGE}
        onValueChange={(value) =>
          value !== NO_STAGE &&
          form.schedules.setStage(schedule.key, { key: value })
        }
      >
        <SelectTrigger
          aria-label={`${name} 선발 단계`}
          aria-invalid={!current}
          className="w-48"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_STAGE} disabled>
            단계 고르기
          </SelectItem>
          {stages.map((stage, index) => (
            <SelectItem key={stage.key} value={stage.key}>
              {`${index + 1}. ${stage.name.trim() || '이름 없는 단계'}`}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={current ? schedule.stage!.role : NO_STAGE}
        disabled={!current}
        onValueChange={(value) =>
          value !== NO_STAGE &&
          form.schedules.setStage(schedule.key, { role: value as StageRole })
        }
      >
        <SelectTrigger aria-label={`${name} 단계에서의 역할`} className="w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_STAGE} disabled>
            역할
          </SelectItem>
          {ROLES.map((role) => (
            <SelectItem key={role} value={role}>
              {STAGE_ROLE_LABELS[role]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * 일정그룹에 붙일 항목 고르기: 구분마다 여러 개를 고를 수 있다(다른 구분끼리 그리고, 같은 구분끼리 또는).
 * 골라 담기 구분은 붙일 수 없고, 선발 과정 일정이 있으면 지원할 때 고르는 구분만. 새 항목은 저장한 뒤 붙인다
 */
function ScheduleGroupTracks({
  form,
  groupKey,
}: {
  form: ActivityForm;
  groupKey: string;
}) {
  const { draft } = form;
  const group = draft.scheduleGroups.find((g) => g.key === groupKey);
  if (!group) return null;
  const attached = new Set(liveTrackKeys(draft, group.trackKeys));
  const hasSelection = group.schedules.some((s) => s.phase === 'SELECTION');
  const unsaved = draft.groups.some((g) => g.tracks.some((t) => !t.id));
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="caption" tone="muted" className="flex-1">
          붙인 항목을 모두 만족하는 사람에게 기본 일정에 더해 보여요. 다른
          구분끼리는 그리고, 같은 구분끼리는 또는이에요
        </Text>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-destructive"
          onClick={() => {
            form.scheduleGroups.remove(group.key);
            focusSoon('[aria-label="일정 보기"] [aria-checked="true"]');
          }}
        >
          일정그룹 빼기
        </Button>
      </div>
      {draft.groups.map((g) => {
        const allowed = canAttach(g, hasSelection);
        return (
          <fieldset key={g.key} className="flex flex-col gap-1.5">
            <legend className="text-caption text-muted-foreground">
              {`${g.name.trim() || '이름 없는 묶음'} (${TRACK_GROUP_MODE_LABELS[g.mode]})`}
              {!allowed &&
                (g.mode === 'PICK'
                  ? ': 골라 담기는 붙일 수 없어요'
                  : ': 선발 과정 일정이 있으면 붙일 수 없어요')}
            </legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {g.tracks.map((track) => {
                const on = attached.has(track.key);
                // 붙인 것은 규칙에 어긋나도 뗄 수 있게 둔다
                const disabled = !on && (!allowed || !track.id);
                return (
                  <label
                    key={track.key}
                    className="flex items-center gap-2 text-body aria-disabled:opacity-50"
                    aria-disabled={disabled}
                  >
                    <Checkbox
                      checked={on}
                      disabled={disabled}
                      onCheckedChange={(checked) =>
                        form.scheduleGroups.toggleTrack(
                          group.key,
                          track.key,
                          checked === true,
                        )
                      }
                    />
                    {track.name.trim() || '이름 없는 항목'}
                    {!track.id && (
                      <span className="text-caption text-muted-foreground">
                        (저장 뒤)
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {unsaved && (
        <Text variant="caption" tone="muted">
          저장하지 않은 항목은 일정그룹에 붙일 수 없어요. 활동을 먼저 저장해
          주세요(새 항목 하나의 일정은 그 항목 보기에서 바로 넣을 수 있어요)
        </Text>
      )}
    </div>
  );
}

'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import {
  collectionErrorMessage,
  deleteCollectionLabel,
  differingFields,
  FIELDS,
  fieldList,
  personLabel,
  PHASES,
  phaseLabel,
  saveCollectionLabel,
  useRefreshCollection,
  VERDICT_LABELS,
  type CollectionItem,
} from '@/entities/collection';
import { formatDateTime } from '@/shared/lib';
import {
  ConfirmDialog,
  DateTimeInputs,
  focusRow,
  RowActions,
  Section,
  SectionError,
  type DateTimeDraft,
} from '@/shared/ui';
import {
  COMMENT_MAX,
  newSchedule,
  toActivity,
  toDraft,
  type ActivityDraft,
  type ScheduleDraft,
} from '../lib/draft';

/**
 * 칸별 정답 편집기. 반영할 값(effective)으로 채워 두고, 고친 것을 정답 전체로 통째로 저장한다(PUT label).
 * 원본(collected)과 다른 칸이 "고친 칸"이 되고, 고친 칸이 없으면 "이 결과는 맞음"이나 글 피드백만으로도 남길 수 있다.
 * 서버 400의 안내(칸 이름)는 그대로 보인다
 */
export function LabelEditor({ item }: { item: CollectionItem }) {
  return (
    // 저장하거나 다른 곳에서 바뀌면 받은 값으로 초안을 다시 만든다
    <LabelForm
      key={`${item.label?.updatedAt ?? ''}|${item.status}|${item.decidedAt ?? ''}`}
      item={item}
    />
  );
}

function LabelForm({ item }: { item: CollectionItem }) {
  const id = useId();
  const addId = useId();
  const refresh = useRefreshCollection();
  const [draft, setDraft] = useState<ActivityDraft>(() =>
    toDraft(item.effective),
  );
  const [marked, setMarked] = useState(item.label?.verdict === 'CORRECT');
  const [comment, setComment] = useState(item.label?.comment ?? '');
  const [removing, setRemoving] = useState(false);
  const set = <K extends keyof ActivityDraft>(
    key: K,
    value: ActivityDraft[K],
  ) => setDraft((current) => ({ ...current, [key]: value }));

  const changed = differingFields(toActivity(draft), item.collected, FIELDS);
  const save = useMutation({
    mutationFn: () =>
      saveCollectionLabel(item.id, {
        correct: toActivity(draft),
        markedCorrect: marked,
        comment: comment.trim() || null,
      }),
    onSuccess: async () => {
      await refresh();
      toast('정답을 저장했어요');
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteCollectionLabel(item.id),
    onSuccess: async () => {
      await refresh();
      setRemoving(false);
      toast('라벨을 지웠어요');
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  const patchSchedule = (key: string, change: Partial<ScheduleDraft>) =>
    set(
      'schedules',
      draft.schedules.map((s) => (s.key === key ? { ...s, ...change } : s)),
    );
  const moveSchedule = (index: number, delta: -1 | 1) => {
    const next = [...draft.schedules];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    set('schedules', next);
  };

  const label = item.label;
  return (
    <Section title="정답 입력">
      <Text variant="caption" tone="muted" className="px-1">
        {item.status === 'PENDING'
          ? '반영할 값으로 채워 뒀어요. 활동이 아직 없어 정답을 저장해도 이 결과의 반영할 값만 바뀌고, 공개할 때 그 값이 들어가요'
          : item.activityId
            ? '반영할 값으로 채워 뒀어요. 고친 칸은 이미 반영한 활동에도 들어가요'
            : '반영할 값으로 채워 뒀어요'}
      </Text>
      {label && (
        <div className="flex flex-col gap-1 rounded-md border border-border px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="mint">{VERDICT_LABELS[label.verdict]}</Badge>
            <Text variant="caption" tone="muted" tabular>
              {formatDateTime(label.updatedAt)}
              {label.labelledByUser &&
                ` · ${personLabel(label.labelledByUser)}`}
            </Text>
          </div>
          {label.correctedFields.length > 0 && (
            <Text variant="body">
              고친 칸: {fieldList(label.correctedFields)}
            </Text>
          )}
          {label.comment && (
            <Text variant="body" className="whitespace-pre-wrap break-words">
              {label.comment}
            </Text>
          )}
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-5">
        <Group title="이름">
          <TextField
            label="이름"
            value={draft.name}
            onChange={(v) => set('name', v)}
          />
        </Group>
        <Group title="모집 기간">
          <MomentField
            label="모집 시작"
            value={draft.recruitmentFrom}
            onChange={(v) => set('recruitmentFrom', v)}
          />
          <MomentField
            label="모집 끝"
            value={draft.recruitmentTo}
            onChange={(v) => set('recruitmentTo', v)}
          />
        </Group>
        <Group title="진행 기간">
          <MomentField
            label="진행 시작"
            value={draft.periodFrom}
            onChange={(v) => set('periodFrom', v)}
          />
          <MomentField
            label="진행 끝"
            value={draft.periodTo}
            onChange={(v) => set('periodTo', v)}
          />
        </Group>
        <Group title="장소">
          <TextField
            label="장소 이름"
            value={draft.placeName}
            onChange={(v) => set('placeName', v)}
          />
          <TextField
            label="주소"
            value={draft.placeAddress}
            onChange={(v) => set('placeAddress', v)}
          />
          <TextField
            label="짧은 이름"
            value={draft.placeShort}
            onChange={(v) => set('placeShort', v)}
            help="목록에 보이는 짧은 장소(예: 서울)"
          />
        </Group>
        <Group title="링크">
          <TextField
            label="신청 링크"
            value={draft.applyUrl}
            onChange={(v) => set('applyUrl', v)}
            url
          />
          <TextField
            label="공식 안내 링크"
            value={draft.officialUrl}
            onChange={(v) => set('officialUrl', v)}
            url
          />
        </Group>
        <Group title="소개">
          <Field>
            <FieldLabel htmlFor={`${id}-description`}>소개</FieldLabel>
            <Textarea
              className="border border-border"
              id={`${id}-description`}
              rows={5}
              value={draft.description}
              onChange={(e) => set('description', e.target.value)}
            />
          </Field>
          <TextField
            label="소개 원문 주소"
            value={draft.descriptionSourceUrl}
            onChange={(v) => set('descriptionSourceUrl', v)}
            url
          />
        </Group>
        <Group title="참여 조건 · 혜택">
          <LinesField
            label="참여 조건"
            value={draft.eligibility}
            onChange={(v) => set('eligibility', v)}
          />
          <LinesField
            label="우대 조건"
            value={draft.preferredEligibility}
            onChange={(v) => set('preferredEligibility', v)}
          />
          <TextField
            label="참가비"
            value={draft.fee}
            onChange={(v) => set('fee', v)}
          />
          <LinesField
            label="혜택"
            value={draft.benefits}
            onChange={(v) => set('benefits', v)}
          />
        </Group>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 flex w-full items-center gap-2">
            <Text variant="control" className="flex-1">
              일정
            </Text>
            <Button
              id={addId}
              type="button"
              variant="outline"
              size="sm"
              icon="add"
              onClick={() => {
                const schedule = newSchedule();
                set('schedules', [...draft.schedules, schedule]);
                focusRow(schedule.key, addId);
              }}
            >
              일정
            </Button>
          </legend>
          {draft.schedules.length === 0 ? (
            <Text variant="body" tone="muted" className="px-1">
              일정이 없어요
            </Text>
          ) : (
            <ol className="flex flex-col gap-3">
              {draft.schedules.map((schedule, index) => (
                <ScheduleRow
                  key={schedule.key}
                  schedule={schedule}
                  index={index}
                  last={index === draft.schedules.length - 1}
                  onChange={(change) => patchSchedule(schedule.key, change)}
                  onUp={() => moveSchedule(index, -1)}
                  onDown={() => moveSchedule(index, 1)}
                  onRemove={() => {
                    const neighbor =
                      draft.schedules[index + 1] ?? draft.schedules[index - 1];
                    set(
                      'schedules',
                      draft.schedules.filter((s) => s.key !== schedule.key),
                    );
                    focusRow(neighbor?.key ?? null, addId);
                  }}
                />
              ))}
            </ol>
          )}
        </fieldset>

        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <label className="flex items-center gap-2 text-body">
            <Switch checked={marked} onCheckedChange={setMarked} />이 결과는
            맞음
          </label>
          <Field>
            <FieldLabel htmlFor={`${id}-comment`}>피드백 글</FieldLabel>
            <Textarea
              className="border border-border"
              id={`${id}-comment`}
              rows={3}
              maxLength={COMMENT_MAX}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              aria-describedby={`${id}-comment-help`}
            />
            <FieldDescription
              id={`${id}-comment-help`}
              className="px-4 tabular-nums"
            >
              {comment.length} / {COMMENT_MAX}자. 다음 수집 지침에 글로 넘어가요
            </FieldDescription>
          </Field>
          <Text variant="caption" tone="muted" className="px-1">
            {changed.length > 0
              ? `원본에서 고친 칸: ${fieldList(changed)}`
              : '원본과 같아요. 고친 칸이 없으면 "이 결과는 맞음"이나 글이 있어야 저장돼요'}
          </Text>
          <SectionError
            message={
              save.isError
                ? collectionErrorMessage(save.error, '다시 시도해 주세요')
                : null
            }
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="mint" disabled={save.isPending}>
              {save.isPending ? '저장하는 중' : '정답 저장'}
            </Button>
            {label && (
              <ConfirmDialog
                open={removing}
                onOpenChange={(next) => {
                  setRemoving(next);
                  if (next) remove.reset();
                }}
                trigger={
                  <Button
                    type="button"
                    variant="outline"
                    className="text-destructive"
                  >
                    라벨 지우기
                  </Button>
                }
                title="라벨 지우기"
                message={
                  '이 결과의 정답 라벨을 지워요\n활동에 이미 넣은 값은 그대로 남아요'
                }
                action="지우기"
                variant="destructive-fill"
                onConfirm={() => remove.mutate()}
                pending={remove.isPending}
                error={
                  remove.isError
                    ? collectionErrorMessage(
                        remove.error,
                        '라벨을 지우지 못했어요. 다시 시도해 주세요',
                      )
                    : null
                }
              />
            )}
          </div>
        </div>
      </form>
    </Section>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1">
        <Text variant="control">{title}</Text>
      </legend>
      <div className="grid gap-3 md:grid-cols-2 [&>*:only-child]:md:col-span-2">
        {children}
      </div>
    </fieldset>
  );
}

function TextField({
  label,
  value,
  onChange,
  help,
  url,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
  url?: boolean;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        className="border border-border"
        id={id}
        type={url ? 'url' : 'text'}
        inputMode={url ? 'url' : undefined}
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={help ? `${id}-help` : undefined}
      />
      {help && (
        <FieldDescription id={`${id}-help`} className="px-4">
          {help}
        </FieldDescription>
      )}
    </Field>
  );
}

function LinesField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}(한 줄에 하나)</FieldLabel>
      <Textarea
        className="border border-border"
        id={id}
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

function MomentField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: DateTimeDraft;
  onChange: (value: DateTimeDraft) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Text variant="caption" tone="muted" className="px-1">
        {label}
      </Text>
      <DateTimeInputs label={label} value={value} onChange={onChange} />
    </div>
  );
}

function ScheduleRow({
  schedule,
  index,
  last,
  onChange,
  onUp,
  onDown,
  onRemove,
}: {
  schedule: ScheduleDraft;
  index: number;
  last: boolean;
  onChange: (change: Partial<ScheduleDraft>) => void;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}) {
  const id = useId();
  const name = `${index + 1}번 일정`;
  return (
    <li
      data-row={schedule.key}
      className="flex flex-col gap-3 rounded-lg border border-border p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="body" weight="semibold" className="flex-1 tabular-nums">
          {`${index + 1}.`}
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
      <div className="grid gap-3 md:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`${id}-phase`}>
            <span className="sr-only">{`${name} `}</span>구분
          </FieldLabel>
          <Select
            value={schedule.phase}
            onValueChange={(next) =>
              onChange({ phase: next as ScheduleDraft['phase'] })
            }
          >
            <SelectTrigger id={`${id}-phase`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PHASES.map((phase) => (
                <SelectItem key={phase} value={phase}>
                  {phaseLabel(phase)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-title`}>
            <span className="sr-only">{`${name} `}</span>제목
          </FieldLabel>
          <Input
            className="border border-border"
            id={`${id}-title`}
            autoComplete="off"
            value={schedule.title}
            onChange={(e) => onChange({ title: e.target.value })}
          />
        </Field>
        <div className="flex flex-col gap-1.5">
          <Text variant="caption" tone="muted" className="px-1">
            시작
          </Text>
          <DateTimeInputs
            label={`${name} 시작`}
            value={schedule.from}
            onChange={(from) => onChange({ from })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Text variant="caption" tone="muted" className="px-1">
            끝
          </Text>
          <DateTimeInputs
            label={`${name} 끝`}
            value={schedule.to}
            onChange={(to) => onChange({ to })}
          />
        </div>
        <Field>
          <FieldLabel htmlFor={`${id}-label`}>
            <span className="sr-only">{`${name} `}</span>글자 날짜
          </FieldLabel>
          <Input
            className="border border-border"
            id={`${id}-label`}
            autoComplete="off"
            value={schedule.dateLabel}
            onChange={(e) => onChange({ dateLabel: e.target.value })}
          />
          <FieldDescription className="px-4">
            날짜로 못 적는 때(예: 11월 중순)
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-source`}>
            <span className="sr-only">{`${name} `}</span>원문 링크
          </FieldLabel>
          <Input
            className="border border-border"
            id={`${id}-source`}
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={schedule.sourceUrl}
            onChange={(e) => onChange({ sourceUrl: e.target.value })}
          />
        </Field>
      </div>
    </li>
  );
}

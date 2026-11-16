'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Checkbox,
  Field,
  FieldDescription,
  FieldGroup,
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
  TRACK_GROUP_MODE_LABELS,
  useRefreshActivities,
  type Activity,
} from '@/entities/activity';
import {
  ASSIGNMENT_FIELD_MESSAGES,
  assignmentErrorMessage,
  createAssignment,
  invalidFields,
  updateAssignment,
  useRefreshAssignments,
  type Assignment,
  type AssignmentInput,
  type Chapter,
} from '@/entities/assignment';
import { ApiError } from '@/shared/api';
import { DateTimeInputs, EditSheet } from '@/shared/ui';
import {
  assignmentProblems,
  dueChanged,
  LIMITS,
  toDraft,
  toInput,
  type AssignmentDraft,
} from '../lib/draft';

// Radix Select는 빈 값을 받지 않아 "챕터 없음"을 이 값으로 둔다
const NO_CHAPTER = '__none__';

/**
 * 과제 만들기 · 고치기 시트(서버 "과제"). editing을 주면 고치기(통째로 바꾸기), 아니면 만들기다.
 * 만들거나 마감을 바꾸면 서버가 대상 참가자에게 알림(ASSIGNMENT_POSTED)을 보내므로 저장 버튼 위에 먼저 알린다
 */
export function AssignmentSheet({
  activity,
  chapters,
  editing,
  defaultChapterId,
  trigger,
}: {
  activity: Activity;
  chapters: Chapter[];
  editing?: Assignment;
  /** 만들기에서 처음 고를 챕터(챕터 묶음의 "과제 더하기") */
  defaultChapterId?: string | null;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title={editing ? '과제 고치기' : '과제 만들기'}
      trigger={trigger}
    >
      <AssignmentForm
        activity={activity}
        chapters={chapters}
        editing={editing}
        defaultChapterId={defaultChapterId ?? null}
        onDone={() => setOpen(false)}
      />
    </EditSheet>
  );
}

/** 칸 아래 안내 · 문제 한 줄. 문제가 있으면 빨강 */
function Help({ id, problem }: { id: string; problem: string | undefined }) {
  if (!problem) return null;
  return (
    <FieldDescription id={id} className="-mt-2 px-4 text-destructive">
      {problem}
    </FieldDescription>
  );
}

function AssignmentForm({
  activity,
  chapters,
  editing,
  defaultChapterId,
  onDone,
}: {
  activity: Activity;
  chapters: Chapter[];
  editing?: Assignment;
  defaultChapterId: string | null;
  onDone: () => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<AssignmentDraft>(() => ({
    ...toDraft(editing),
    ...(!editing && defaultChapterId && { chapterId: defaultChapterId }),
  }));
  const [touched, setTouched] = useState(false);
  const refresh = useRefreshAssignments(activity.id);
  const refreshActivities = useRefreshActivities();
  const set = <K extends keyof AssignmentDraft>(
    key: K,
    value: AssignmentDraft[K],
  ) => setDraft((d) => ({ ...d, [key]: value }));

  const save = useMutation({
    mutationFn: (input: AssignmentInput) =>
      editing
        ? updateAssignment(editing.id, input)
        : createAssignment(activity.id, input),
    onSuccess: async () => {
      await refresh();
      toast(editing ? '과제를 고쳤어요' : '과제를 만들었어요');
      onDone();
    },
    onError: (error) => {
      // 없는 과제 · 챕터 · 트랙: 그사이 다른 운영자가 바꿨을 수 있다
      const fields = invalidFields(error);
      if (error instanceof ApiError && error.code === 'ASSIGNMENT_NOT_FOUND')
        void refresh();
      if (fields.includes('chapterId')) void refresh();
      if (fields.includes('trackIds')) void refreshActivities();
    },
  });

  const problems = assignmentProblems(draft);
  const valid = Object.keys(problems).length === 0;
  const shown = (key: keyof typeof problems) =>
    touched ? problems[key] : undefined;
  // 서버 400이 가리킨 칸은 그 칸 아래에 보인다
  const serverFields = save.isError ? invalidFields(save.error) : [];
  const serverProblem = (field: string) =>
    serverFields.includes(field) ? ASSIGNMENT_FIELD_MESSAGES[field] : undefined;
  const problemOf = (field: keyof typeof problems) =>
    shown(field) ?? serverProblem(field);

  const willNotify = editing ? dueChanged(editing.dueAt, draft) : true;
  const targets = editing?.counts?.targets;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    const input = toInput(draft);
    if (!valid || !input || save.isPending) return;
    save.mutate(input);
  };

  const groups = activity.trackGroups.filter(
    (g) => (g.mode ?? 'APPLY') !== 'PICK' && g.tracks.some((t) => t.id),
  );
  /** 대상 트랙 켜고 끄기. 켠 항목은 구분 순서로 둔다(연달아 눌러도 앞 변경을 잃지 않게 함수로 고친다) */
  const toggleTrack = (trackId: string, on: boolean) => {
    const order = groups.flatMap((g) => g.tracks.map((t) => t.id));
    setDraft((d) => {
      const rest = d.trackIds.filter((t) => t !== trackId);
      return {
        ...d,
        trackIds: on
          ? [...rest, trackId].sort(
              (a, b) => order.indexOf(a) - order.indexOf(b),
            )
          : rest,
      };
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <fieldset
        disabled={save.isPending}
        className="flex min-w-0 flex-col gap-4"
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-title`}>제목</FieldLabel>
            <Input
              id={`${id}-title`}
              value={draft.title}
              maxLength={LIMITS.title}
              placeholder="예: PR 올리기"
              autoComplete="off"
              aria-invalid={problemOf('title') ? true : undefined}
              aria-describedby={`${id}-title-help`}
              onChange={(e) => set('title', e.target.value)}
            />
          </Field>
          <Help id={`${id}-title-help`} problem={problemOf('title')} />
          <Field>
            <FieldLabel htmlFor={`${id}-description`}>설명</FieldLabel>
            <Textarea
              id={`${id}-description`}
              value={draft.description}
              rows={4}
              maxLength={LIMITS.description}
              placeholder="할 일 (선택)"
              aria-invalid={problemOf('description') ? true : undefined}
              aria-describedby={`${id}-description-help`}
              onChange={(e) => set('description', e.target.value)}
            />
          </Field>
          <Help
            id={`${id}-description-help`}
            problem={problemOf('description')}
          />
          <Field>
            <FieldLabel htmlFor={`${id}-how`}>제출 방법</FieldLabel>
            <Textarea
              id={`${id}-how`}
              value={draft.howToSubmit}
              rows={2}
              maxLength={LIMITS.howToSubmit}
              placeholder="무엇의 링크를 낼지 (선택). 예: 저장소의 PR 주소를 내 주세요"
              aria-invalid={problemOf('howToSubmit') ? true : undefined}
              aria-describedby={`${id}-how-help`}
              onChange={(e) => set('howToSubmit', e.target.value)}
            />
          </Field>
          <Help id={`${id}-how-help`} problem={problemOf('howToSubmit')} />
        </FieldGroup>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 px-1 text-caption text-muted-foreground">
            마감
          </legend>
          <DateTimeInputs
            label="마감"
            value={draft.dueAt}
            invalid={problemOf('dueAt') !== undefined}
            onChange={(value) => set('dueAt', value)}
          />
          <Text
            variant="caption"
            tone={problemOf('dueAt') ? 'destructive' : 'muted'}
            className="px-1"
          >
            {problemOf('dueAt') ?? '시각을 비우면 그날 23:59가 마감이에요'}
          </Text>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 px-1 text-caption text-muted-foreground">
            열리는 때 (선택)
          </legend>
          <DateTimeInputs
            label="열리는 때"
            value={draft.opensAt}
            invalid={serverProblem('opensAt') !== undefined}
            onChange={(value) => set('opensAt', value)}
          />
          <Text
            variant="caption"
            tone={serverProblem('opensAt') ? 'destructive' : 'muted'}
            className="px-1"
          >
            {serverProblem('opensAt') ??
              '비우면 바로 낼 수 있어요. 시각을 비우면 그날 00:00부터예요'}
          </Text>
        </fieldset>

        <label className="flex items-center gap-2 px-1 text-body">
          <Switch
            checked={draft.acceptLate}
            onCheckedChange={(on) => set('acceptLate', on)}
          />
          늦은 제출 받기
        </label>
        <Text variant="caption" tone="muted" className="-mt-2 px-1">
          켜면 마감 뒤에도 낼 수 있고 &quot;늦게 냄&quot;으로 표시돼요
        </Text>

        <Field>
          <FieldLabel htmlFor={`${id}-chapter`}>챕터</FieldLabel>
          <Select
            value={draft.chapterId || NO_CHAPTER}
            onValueChange={(value) =>
              set('chapterId', value === NO_CHAPTER ? '' : value)
            }
          >
            <SelectTrigger
              id={`${id}-chapter`}
              aria-invalid={serverProblem('chapterId') ? true : undefined}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_CHAPTER}>챕터 없음</SelectItem>
              {chapters.map((chapter) => (
                <SelectItem key={chapter.id} value={chapter.id}>
                  {chapter.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Text
          variant="caption"
          tone={serverProblem('chapterId') ? 'destructive' : 'muted'}
          className="-mt-2 px-1"
        >
          {serverProblem('chapterId') ??
            '저장한 챕터만 고를 수 있어요. 새 챕터는 먼저 챕터를 저장해 주세요'}
        </Text>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 px-1 text-caption text-muted-foreground">
            대상 트랙
          </legend>
          {groups.length === 0 ? (
            <Text variant="caption" tone="muted" className="px-1">
              참가자가 속하는 구분(지원할 때 고름 · 호스트가 배정)이 없어 모든
              참가자가 대상이에요
            </Text>
          ) : (
            <>
              <Text variant="caption" tone="muted" className="px-1">
                {draft.trackIds.length === 0
                  ? '대상: 모든 참가자. 다른 구분끼리는 그리고, 같은 구분끼리는 또는이에요'
                  : `대상: ${groups
                      .flatMap((g) =>
                        g.tracks.filter(
                          (t) => t.id && draft.trackIds.includes(t.id),
                        ),
                      )
                      .map((t) => t.name)
                      .join(' · ')}`}
              </Text>
              {groups.map((group) => (
                <div
                  key={group.id ?? group.name}
                  role="group"
                  aria-label={`대상 ${group.name}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1"
                >
                  <Text variant="caption" tone="muted" className="w-full">
                    {`${group.name} (${TRACK_GROUP_MODE_LABELS[group.mode ?? 'APPLY']})`}
                  </Text>
                  {group.tracks.map(
                    (track) =>
                      track.id && (
                        <label
                          key={track.id}
                          className="flex items-center gap-2 text-body"
                        >
                          <Checkbox
                            checked={draft.trackIds.includes(track.id)}
                            onCheckedChange={(checked) =>
                              toggleTrack(track.id!, checked === true)
                            }
                          />
                          {track.name}
                        </label>
                      ),
                  )}
                </div>
              ))}
            </>
          )}
          {serverProblem('trackIds') && (
            <Text variant="caption" tone="destructive" className="px-1">
              {serverProblem('trackIds')}
            </Text>
          )}
        </fieldset>
      </fieldset>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        {willNotify && (
          <Text variant="caption" tone="amber" role="note">
            {editing
              ? `마감을 바꿨어요. 저장하면 대상 참가자${targets !== undefined ? ` ${targets}명` : ''}에게 "마감이 바뀌었어요" 알림이 가고, 마감 하루 전 알림도 새 마감에 맞춰 다시 가요`
              : '만들면 대상인 확정된 참가자에게 "새 과제가 있어요" 알림이 바로 가요. 마감 하루 전에 아직 내지 않은 사람에게도 알림이 가요'}
          </Text>
        )}
        {save.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {assignmentErrorMessage(
              save.error,
              '저장하지 못했어요. 다시 시도해 주세요',
            )}
          </Text>
        )}
        <Button
          type="submit"
          size="lg"
          className="aria-disabled:opacity-50"
          aria-disabled={(touched && !valid) || save.isPending}
        >
          {editing
            ? willNotify
              ? '저장하고 알리기'
              : '저장하기'
            : '만들고 알리기'}
        </Button>
      </div>
    </form>
  );
}

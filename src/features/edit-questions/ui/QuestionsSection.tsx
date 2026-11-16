'use client';

import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Switch,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import {
  QUESTION_KIND_LABELS,
  QUESTION_KINDS,
  questionsErrorMessage,
  useApplicationForm,
  useRefreshApplicationForm,
  useUpdateApplicationForm,
  type ApplicationForm,
  type QuestionKind,
} from '@/entities/application-form';
import { ApiError } from '@/shared/api';
import { focusRow, LoadError, RowActions, Section } from '@/shared/ui';
import {
  isChoice,
  LIMITS,
  newQuestion,
  questionProblems,
  toDraft,
  toQuestion,
  type DraftQuestion,
} from '../lib/draft';

/**
 * 지원서 질문(활동 편집 안의 절, 서버 "지원서 질문과 답변"). 활동 저장과 따로 저장한다(서버 주소가 따로다).
 * 앱에서 신청받는 활동만 질문을 둔다(바깥 신청 링크는 409 NOT_APP_JOIN)
 */
export function QuestionsSection({ activityId }: { activityId: string }) {
  const form = useApplicationForm(activityId);
  return form.data ? (
    // 저장하면 응답으로 초안을 다시 만든다(새 질문이 id를 받는다)
    <QuestionsEditor
      key={JSON.stringify(form.data)}
      activityId={activityId}
      form={form.data}
    />
  ) : (
    <Section title="지원서 질문">
      {form.isError ? (
        <LoadError
          message={questionsErrorMessage(
            form.error,
            '질문을 불러오지 못했어요',
          )}
          onRetry={() => void form.refetch()}
        />
      ) : (
        <Skeleton className="h-16 w-full" />
      )}
    </Section>
  );
}

function QuestionsEditor({
  activityId,
  form,
}: {
  activityId: string;
  form: ApplicationForm;
}) {
  const addId = useId();
  const { locked } = form;
  const [drafts, setDrafts] = useState(() => form.questions.map(toDraft));
  const update = useUpdateApplicationForm(activityId);
  const refresh = useRefreshApplicationForm(activityId);
  const body = drafts.map((draft) => toQuestion(draft, locked));
  const changed = JSON.stringify(body) !== JSON.stringify(form.questions);
  const problems = drafts.flatMap((draft, index) =>
    // 잠긴 질문은 고칠 수 없어 검사하지 않는다(받은 그대로 보낸다)
    locked && draft.original
      ? []
      : questionProblems(draft).map((p) => `${index + 1}번: ${p}`),
  );
  const full = drafts.length >= LIMITS.questions;
  const save = useMutation({
    mutationFn: () => update(body),
    onSuccess: () => toast('지원서 질문을 저장했어요'),
    onError: (error) => {
      // 그사이 첫 신청이 들어와 잠겼거나 다른 운영자가 고쳤을 수 있다
      if (
        error instanceof ApiError &&
        (error.code === 'QUESTIONS_LOCKED' || error.status === 400)
      )
        void refresh();
    },
  });

  const edit = (key: string, change: Partial<DraftQuestion>) =>
    setDrafts((prev) =>
      prev.map((d) => (d.key === key ? { ...d, ...change } : d)),
    );
  const move = (index: number, d: -1 | 1) =>
    setDrafts((prev) => {
      const next = [...prev];
      [next[index], next[index + d]] = [next[index + d], next[index]];
      return next;
    });

  return (
    <Section
      title="지원서 질문"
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
            const question = newQuestion();
            setDrafts((prev) => [...prev, question]);
            focusRow(question.key, addId);
          }}
        >
          질문
        </Button>
      }
    >
      <Text variant="caption" tone="muted" className="px-1">
        {locked
          ? '신청이 들어와 기존 질문은 고치거나 뺄 수 없어요. 순서 바꾸기와 새 질문 더하기만 돼요. 새 필수 질문은 앞으로의 신청에만 필수예요'
          : `신청할 때 받을 질문이에요. 보이는 순서가 지원서의 순서예요 (${LIMITS.questions}개까지). 활동 저장과 따로 저장해요`}
      </Text>
      {drafts.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          질문이 없어요. 질문이 없으면 답 없이 신청해요
        </Text>
      ) : (
        <ol className="flex flex-col gap-3">
          {drafts.map((draft, index) => (
            <QuestionRow
              key={draft.key}
              draft={draft}
              index={index}
              last={index === drafts.length - 1}
              frozen={locked && draft.original !== undefined}
              onEdit={(change) => edit(draft.key, change)}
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
        {save.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {questionsErrorMessage(
              save.error,
              '질문을 저장하지 못했어요. 다시 시도해 주세요',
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
          질문 저장하기
        </Button>
      </div>
    </Section>
  );
}

function QuestionRow({
  draft,
  index,
  last,
  frozen,
  onEdit,
  onUp,
  onDown,
  onRemove,
}: {
  draft: DraftQuestion;
  index: number;
  last: boolean;
  /** 신청이 있어 고칠 수 없는 받은 질문: 순서만 바꾼다 */
  frozen: boolean;
  onEdit: (change: Partial<DraftQuestion>) => void;
  onUp: () => void;
  onDown: () => void;
  onRemove: () => void;
}) {
  const id = useId();
  const name = `${index + 1}번 질문`;
  return (
    <li
      data-row={draft.key}
      className="flex flex-col gap-3 rounded-lg border border-border p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="body" weight="semibold" className="tabular-nums">
          {`${index + 1}.`}
        </Text>
        {frozen ? (
          <Text variant="body" className="min-w-0 flex-1 break-words">
            {draft.title}
          </Text>
        ) : (
          <span className="flex-1" />
        )}
        {frozen && <Badge variant="outline">고칠 수 없음</Badge>}
        <RowActions
          name={name}
          first={index === 0}
          last={last}
          removable={!frozen}
          onUp={onUp}
          onDown={onDown}
          onRemove={onRemove}
        />
      </div>
      {frozen ? (
        <div className="flex flex-col gap-1 px-1">
          <Text variant="caption" tone="muted">
            {[
              QUESTION_KIND_LABELS[draft.kind],
              draft.required ? '필수' : '선택',
            ].join(' · ')}
          </Text>
          {draft.description && (
            <Text variant="caption" tone="muted" pre>
              {draft.description}
            </Text>
          )}
          {isChoice(draft.kind) && (
            <Text variant="caption" tone="muted">
              {`선택지: ${draft.options.split('\n').join(' · ')}`}
            </Text>
          )}
        </div>
      ) : (
        <>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${id}-title`}>
                <span className="sr-only">{`${name} `}</span>
                제목
              </FieldLabel>
              <Input
                id={`${id}-title`}
                value={draft.title}
                maxLength={LIMITS.title}
                placeholder="실명, 지원 동기"
                autoComplete="off"
                onChange={(e) => onEdit({ title: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-description`}>
                <span className="sr-only">{`${name} `}</span>
                설명
              </FieldLabel>
              <Textarea
                id={`${id}-description`}
                value={draft.description}
                rows={2}
                maxLength={LIMITS.description}
                placeholder="(선택)"
                onChange={(e) => onEdit({ description: e.target.value })}
              />
            </Field>
          </FieldGroup>
          <div className="flex flex-wrap items-center gap-4 px-1">
            <div className="w-48">
              <Select
                value={draft.kind}
                onValueChange={(kind) => onEdit({ kind: kind as QuestionKind })}
              >
                <SelectTrigger aria-label={`${name} 종류`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {QUESTION_KINDS.map((kind) => (
                    <SelectItem key={kind} value={kind}>
                      {QUESTION_KIND_LABELS[kind]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-body">
              <Switch
                checked={draft.required}
                onCheckedChange={(required) => onEdit({ required })}
                aria-label={`${name} 필수`}
              />
              필수
            </label>
          </div>
          {isChoice(draft.kind) && (
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor={`${id}-options`}>
                  <span className="sr-only">{`${name} `}</span>
                  선택지
                </FieldLabel>
                <Textarea
                  id={`${id}-options`}
                  value={draft.options}
                  rows={4}
                  placeholder={`한 줄에 하나 (${LIMITS.optionsMin}~${LIMITS.optionsMax}개)`}
                  onChange={(e) => onEdit({ options: e.target.value })}
                />
              </Field>
            </FieldGroup>
          )}
        </>
      )}
    </li>
  );
}

'use client';

import { useId, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import {
  collectionErrorMessage,
  deleteFieldHint,
  dismissFieldHint,
  HINT_REASON_MESSAGES,
  saveFieldHint,
  useRefreshCollection,
  type FieldHint,
} from '@/entities/collection';
import { ConfirmDialog, SectionError } from '@/shared/ui';
import { formatDateTime } from '@/shared/lib';

/** 힌트 글 길이 상한(서버 400 body) */
export const HINT_MAX = 500;

/**
 * 칸 하나의 힌트: 지금 힌트 · 틀린 횟수 · 적기 · 고치기 · 지우기 · 건너뛰기.
 * 힌트가 필요한 칸(needsHint)이면 안내 문구와 함께 입력칸을 처음부터 열어 두고, 아니면 "힌트 적기"를 눌러 연다.
 * 두 번이 되기 전에도 언제든 적을 수 있다
 */
export function FieldHintRow({
  programId,
  hint,
}: {
  programId: string;
  hint: FieldHint;
}) {
  const id = useId();
  const refresh = useRefreshCollection();
  const [open, setOpen] = useState(hint.needsHint);
  const [text, setText] = useState(hint.hint?.body ?? '');
  const [removing, setRemoving] = useState(false);
  const trimmed = text.trim();

  const save = useMutation({
    mutationFn: () => saveFieldHint(programId, hint.field, trimmed),
    onSuccess: async () => {
      await refresh();
      setOpen(false);
      toast('힌트를 저장했어요. 방법 알아내기를 다시 요청했어요');
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteFieldHint(programId, hint.field),
    onSuccess: async () => {
      await refresh();
      setRemoving(false);
      setText('');
      setOpen(false);
      toast('힌트를 지웠어요');
    },
  });
  const dismiss = useMutation({
    mutationFn: () => dismissFieldHint(programId, hint.field),
    onSuccess: async () => {
      await refresh();
      toast('안내를 건너뛰었어요. 이 칸이 또 틀리면 다시 안내해요');
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (trimmed !== '' && trimmed.length <= HINT_MAX) save.mutate();
  };

  return (
    <div
      className={
        hint.needsHint
          ? 'flex flex-col gap-3 rounded-lg border-2 border-foreground p-4'
          : 'flex flex-col gap-2'
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Text as="h3" variant="control">
          {hint.fieldLabel}
        </Text>
        {hint.needsHint && (
          <Badge variant="destructive">
            <span aria-hidden>! </span>힌트가 필요해요
          </Badge>
        )}
        <Text variant="caption" tone="muted" tabular>
          {hint.wrongCount > 0
            ? `틀린 횟수 ${hint.wrongCount}번${
                hint.hint ? ' (힌트를 적은 뒤부터 셈)' : ''
              }`
            : '틀린 적 없음'}
        </Text>
      </div>
      {hint.needsHint && hint.reason && (
        <Text variant="body" className="font-semibold">
          {HINT_REASON_MESSAGES[hint.reason]}
        </Text>
      )}
      {hint.hint ? (
        <div className="flex flex-col gap-1">
          <Text variant="body" className="whitespace-pre-wrap break-words">
            {hint.hint.body}
          </Text>
          <Text variant="caption" tone="muted" tabular>
            {formatDateTime(hint.hint.updatedAt)}에 적음
          </Text>
        </div>
      ) : (
        !open && (
          <Text variant="caption" tone="muted">
            적어 둔 힌트가 없어요
          </Text>
        )
      )}
      {open ? (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <Field>
            <FieldLabel htmlFor={`${id}-body`}>
              {hint.fieldLabel} 힌트
            </FieldLabel>
            <Textarea
              className="border border-border"
              id={`${id}-body`}
              rows={3}
              maxLength={HINT_MAX}
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-describedby={`${id}-help`}
            />
            <FieldDescription id={`${id}-help`} className="px-4 tabular-nums">
              {text.length} / {HINT_MAX}자. 어디서 어떻게 찾는지 적어 주세요.
              예: &quot;모집 마감은 &apos;지원 일정 안내&apos; 표의 서류 접수
              종료일&quot;
            </FieldDescription>
          </Field>
          <SectionError
            message={
              save.isError
                ? collectionErrorMessage(save.error, '다시 시도해 주세요')
                : null
            }
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              variant="mint"
              size="sm"
              disabled={save.isPending || trimmed === ''}
            >
              {save.isPending
                ? '저장하는 중'
                : hint.hint
                  ? '힌트 고치기'
                  : '힌트 저장'}
            </Button>
            {!hint.needsHint && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setOpen(false);
                  setText(hint.hint?.body ?? '');
                  save.reset();
                }}
              >
                접기
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`${hint.fieldLabel} 힌트 ${hint.hint ? '고치기' : '적기'}`}
            onClick={() => setOpen(true)}
          >
            {hint.hint ? '고치기' : '힌트 적기'}
          </Button>
          {hint.hint && (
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
                  size="sm"
                  className="text-destructive"
                  aria-label={`${hint.fieldLabel} 힌트 지우기`}
                >
                  지우기
                </Button>
              }
              title="힌트 지우기"
              message={`${hint.fieldLabel} 힌트를 지워요\n이미 지침에 넣은 방법은 그대로 남아요`}
              action="지우기"
              variant="destructive-fill"
              onConfirm={() => remove.mutate()}
              pending={remove.isPending}
              error={
                remove.isError
                  ? collectionErrorMessage(
                      remove.error,
                      '힌트를 지우지 못했어요. 다시 시도해 주세요',
                    )
                  : null
              }
            />
          )}
        </div>
      )}
      {hint.needsHint && (
        <div className="flex flex-col items-start gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={dismiss.isPending}
            onClick={() => {
              dismiss.reset();
              dismiss.mutate();
            }}
          >
            이번엔 건너뛰기
          </Button>
          {dismiss.isError && (
            <Text variant="caption" tone="destructive" role="alert">
              {collectionErrorMessage(dismiss.error, '건너뛰지 못했어요')}
            </Text>
          )}
        </div>
      )}
    </div>
  );
}

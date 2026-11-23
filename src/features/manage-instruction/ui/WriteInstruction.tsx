'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Switch,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import {
  collectionErrorMessage,
  createInstruction,
  useRefreshCollection,
  type InstructionScope,
} from '@/entities/collection';
import { EditSheet } from '@/shared/ui';

/** 서버 한도: 본문 60000자, 메모 500자 */
const BODY_MAX = 60000;
const NOTE_MAX = 500;

/**
 * 운영자가 새 판을 쓰는 시트. 지금 적용 중인 판의 본문으로 채워 두고 고쳐 쓴다.
 * 켜 두면 만들자마자 적용하고(지금 적용 중인 판은 물러난다), 끄면 후보로 남는다
 */
export function WriteInstruction({
  scope,
  programId,
  initialBody,
  trigger,
}: {
  scope: InstructionScope;
  programId: string | null;
  initialBody: string;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title={scope === 'COMMON' ? '공통 지침 새 판' : '시리즈 지침 새 판'}
      trigger={trigger}
    >
      <WriteForm
        scope={scope}
        programId={programId}
        initialBody={initialBody}
        onDone={() => setOpen(false)}
      />
    </EditSheet>
  );
}

function WriteForm({
  scope,
  programId,
  initialBody,
  onDone,
}: {
  scope: InstructionScope;
  programId: string | null;
  initialBody: string;
  onDone: () => void;
}) {
  const id = useId();
  const refresh = useRefreshCollection();
  const [body, setBody] = useState(initialBody);
  const [note, setNote] = useState('');
  const [activate, setActivate] = useState(false);
  const create = useMutation({
    mutationFn: () =>
      createInstruction({
        scope,
        programId: scope === 'PROGRAM' ? programId : null,
        body,
        note: note.trim() || null,
        activate,
      }),
    onSuccess: async () => {
      await refresh();
      toast(activate ? '새 판을 적용했어요' : '새 판을 후보로 만들었어요');
      onDone();
    },
  });
  const empty = body.trim() === '';
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!empty) create.mutate();
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-1">
      <Field>
        <FieldLabel htmlFor={`${id}-body`}>본문</FieldLabel>
        <Textarea
          id={`${id}-body`}
          rows={16}
          maxLength={BODY_MAX}
          spellCheck={false}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="border border-border font-mono text-caption"
          aria-describedby={`${id}-body-help`}
        />
        <FieldDescription id={`${id}-body-help`} className="px-4 tabular-nums">
          {body.length} / {BODY_MAX}자
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-note`}>메모</FieldLabel>
        <Input
          className="border border-border"
          id={`${id}-note`}
          maxLength={NOTE_MAX}
          autoComplete="off"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="무엇을 고쳤는지"
        />
      </Field>
      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2 text-body">
          <Switch checked={activate} onCheckedChange={setActivate} />
          만들면서 바로 적용
        </label>
        <Text variant="caption" tone="muted" className="px-1">
          끄면 후보로 남고, 지침 화면에서 적용할 수 있어요
        </Text>
      </div>
      {create.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {collectionErrorMessage(create.error, '새 판을 만들지 못했어요')}
        </Text>
      )}
      <Button
        type="submit"
        variant="mint"
        size="lg"
        disabled={create.isPending || empty}
      >
        {create.isPending ? '만드는 중' : '새 판 만들기'}
      </Button>
    </form>
  );
}

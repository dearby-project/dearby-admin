'use client';

import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Input,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
  toast,
} from '@dearby/design-system';
import {
  ALIAS_MAX_COUNT,
  ALIAS_MAX_LENGTH,
  aliasesProblem,
  CATEGORY_KIND_LABEL,
  categoryTreeKey,
  createCategory,
  nextPosition,
  parseAliases,
  selfAndDescendants,
  updateCategory,
  type CategoryInput,
  type CategoryKind,
  type CategoryRow,
} from '@/entities/category';
import { isStaleError } from '@/shared/api';
import { EditSheet } from '@/shared/ui';
import { categoryErrorMessage } from '../model/errors';

// Radix Select는 빈 값을 받지 않아 맨 위 단계를 이 값으로 둔다
const ROOT = 'root';
// 서버 규칙: 언어마다 30자까지
const NAME_MAX = 30;

/**
 * 분류 만들기 · 고치기 시트(종류는 직무 · 직급). editing을 주면 고치기(전체 바꾸기), 아니면 parentId 아래에 만들기다.
 * 부모는 펼친 나무에서 고르고, 고치기에서는 자기 자신과 그 아래 분류를 뺀다(서버도 400으로 막는다)
 */
export function CategorySheet({
  kind,
  rows,
  editing,
  parentId = null,
  title,
  trigger,
}: {
  kind: CategoryKind;
  rows: CategoryRow[];
  editing?: CategoryRow;
  parentId?: string | null;
  title: string;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title={title}
      trigger={trigger}
    >
      <CategoryForm
        kind={kind}
        rows={rows}
        editing={editing}
        initialParentId={editing?.parentId ?? parentId}
        onDone={() => setOpen(false)}
      />
    </EditSheet>
  );
}

function CategoryForm({
  kind,
  rows,
  editing,
  initialParentId,
  onDone,
}: {
  kind: CategoryKind;
  rows: CategoryRow[];
  editing?: CategoryRow;
  initialParentId: string | null;
  onDone: () => void;
}) {
  const id = useId();
  const queryClient = useQueryClient();
  const [ko, setKo] = useState(editing?.node.names.ko ?? '');
  const [en, setEn] = useState(editing?.node.names.en ?? '');
  const [aliases, setAliases] = useState(
    editing?.node.aliases.join('\n') ?? '',
  );
  const [parent, setParent] = useState(initialParentId ?? ROOT);
  const [position, setPosition] = useState(
    String(editing?.node.position ?? nextPosition(rows, initialParentId)),
  );
  // 만들기에서 순서를 손대지 않았으면 부모를 바꿀 때 그 부모 아래 맨 뒤 순서로 따라간다
  const [positionTouched, setPositionTouched] = useState(false);
  const changeParent = (value: string) => {
    setParent(value);
    if (!editing && !positionTouched)
      setPosition(String(nextPosition(rows, value === ROOT ? null : value)));
  };

  const blocked = editing ? selfAndDescendants(editing.node) : new Set();
  const parents = rows.filter((row) => !blocked.has(row.node.id));
  const order = Number(position);
  const aliasList = parseAliases(aliases);
  const aliasError = aliasesProblem(aliasList);
  const valid =
    aliasError === null &&
    ko.trim() !== '' &&
    position !== '' &&
    Number.isInteger(order) &&
    order >= 0;

  const label = `${CATEGORY_KIND_LABEL[kind]} 분류`;
  const save = useMutation({
    mutationFn: (input: CategoryInput) =>
      editing
        ? updateCategory(kind, editing.node.id, input)
        : createCategory(kind, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: categoryTreeKey(kind) });
      toast(editing ? `${label}를 고쳤어요` : `${label}를 만들었어요`);
      onDone();
    },
    onError: (error) => {
      if (isStaleError(error))
        void queryClient.invalidateQueries({ queryKey: categoryTreeKey(kind) });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid || save.isPending) return;
    save.mutate({
      parentId: parent === ROOT ? null : parent,
      name: { ko: ko.trim(), en: en.trim() || null },
      position: order,
      aliases: aliasList,
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-ko`}>한국어 이름</FieldLabel>
          <Input
            id={`${id}-ko`}
            value={ko}
            onChange={(e) => setKo(e.target.value)}
            maxLength={NAME_MAX}
            required
            autoFocus
            autoComplete="off"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-en`}>영어 이름</FieldLabel>
          <Input
            id={`${id}-en`}
            value={en}
            onChange={(e) => setEn(e.target.value)}
            maxLength={NAME_MAX}
            placeholder="선택"
            autoComplete="off"
            lang="en"
          />
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={`${id}-parent`} className="px-4">
          부모 분류
        </FieldLabel>
        <Select value={parent} onValueChange={changeParent}>
          <SelectTrigger id={`${id}-parent`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ROOT}>맨 위 단계</SelectItem>
            {parents.map((row) => (
              <SelectItem key={row.node.id} value={row.node.id}>
                {row.path.join(' › ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-position`}>순서</FieldLabel>
          <Input
            id={`${id}-position`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={position}
            onChange={(e) => {
              setPosition(e.target.value);
              setPositionTouched(true);
            }}
            aria-describedby={`${id}-position-help`}
            required
          />
        </Field>
      </FieldGroup>
      <FieldDescription id={`${id}-position-help`} className="-mt-2 px-4">
        형제 가운데 작은 수가 앞이에요. 같으면 한국어 이름 순이에요
      </FieldDescription>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-aliases`}>별칭</FieldLabel>
          <Textarea
            id={`${id}-aliases`}
            value={aliases}
            onChange={(e) => setAliases(e.target.value)}
            rows={4}
            placeholder="한 줄에 하나 (선택)"
            aria-describedby={`${id}-aliases-help`}
            aria-invalid={aliasError !== null}
          />
        </Field>
      </FieldGroup>
      <FieldDescription
        id={`${id}-aliases-help`}
        className={aliasError ? '-mt-2 px-4 text-destructive' : '-mt-2 px-4'}
      >
        {aliasError ??
          `찾을 때 쓰는 다른 이름이에요. 하나에 ${ALIAS_MAX_LENGTH}자, ${ALIAS_MAX_COUNT}개까지예요`}
      </FieldDescription>
      {save.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {categoryErrorMessage(
            save.error,
            editing
              ? '고치지 못했어요. 다시 시도해 주세요'
              : '만들지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      <Button type="submit" size="lg" block disabled={!valid || save.isPending}>
        {editing ? '적용하기' : '만들기'}
      </Button>
    </form>
  );
}

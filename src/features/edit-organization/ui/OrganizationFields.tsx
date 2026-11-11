import { useId, type FormEvent } from 'react';
import {
  Button,
  Field,
  FieldLabel,
  FieldGroup,
  Input,
  Text,
} from '@dearby/design-system';
import { organizationErrorMessage } from '@/entities/organization';
import { errorMessage } from '@/shared/api';
import type { OrganizationForm } from '../model/useOrganizationForm';
import { LogoField } from './LogoField';
import { DetailFields } from './DetailFields';
import { ParentPicker } from './ParentPicker';

/** 폼 칸: 이름 · 상위 조직 · 로고 · 브랜드 색 · 첫 글자. 상태와 저장은 form(model)에서 온다 */
export function OrganizationFields({
  form,
  selfId,
}: {
  form: OrganizationForm;
  selfId?: string;
}) {
  const id = useId();
  const { candidates, logo, save } = form;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.submit();
  };
  const color = form.brandColor;
  const colorInvalid = color !== '' && !/^#[0-9a-f]{6}$/i.test(color);

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-name`}>이름</FieldLabel>
          <Input
            id={`${id}-name`}
            value={form.name}
            onChange={(e) => form.setName(e.target.value)}
            maxLength={form.nameMax}
            required
            autoFocus
            autoComplete="off"
          />
        </Field>
      </FieldGroup>
      <div className="flex flex-col gap-1.5">
        <FieldLabel
          id={`${id}-parent-label`}
          htmlFor={`${id}-parent`}
          className="px-4"
        >
          상위 조직
        </FieldLabel>
        <ParentPicker
          id={`${id}-parent`}
          labelId={`${id}-parent-label`}
          selected={form.parent}
          search={form.search}
          onSearch={form.setSearch}
          results={candidates.data}
          pending={candidates.isPending}
          error={
            candidates.isError
              ? errorMessage(candidates.error, '조직 목록을 불러오지 못했어요')
              : null
          }
          excludeId={selfId}
          onSelect={form.setParent}
          onRetry={() => void candidates.refetch()}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <FieldLabel htmlFor={`${id}-logo`} className="px-4">
          로고
        </FieldLabel>
        <LogoField
          id={`${id}-logo`}
          url={logo.url}
          thumbnail={form.thumbnail}
          inheriting={logo.inheriting}
          hasFile={logo.hasFile}
          clearable={logo.clearable}
          error={logo.error}
          onPick={logo.pick}
          onKeep={logo.keep}
          onClear={logo.clear}
        />
      </div>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-color`}>브랜드 색</FieldLabel>
          <div className="flex items-center gap-2">
            <Input
              id={`${id}-color`}
              value={color}
              onChange={(e) => form.setBrandColor(e.target.value)}
              placeholder="#RRGGBB"
              maxLength={7}
              autoComplete="off"
              aria-invalid={colorInvalid}
              className="flex-1 font-mono"
            />
            <input
              type="color"
              aria-label="브랜드 색 고르기"
              value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#000000'}
              onChange={(e) => form.setBrandColor(e.target.value)}
              className="size-11 shrink-0 cursor-pointer rounded-md border border-border bg-transparent p-1"
            />
          </div>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-initial`}>첫 글자</FieldLabel>
          <Input
            id={`${id}-initial`}
            value={form.initial}
            onChange={(e) => form.setInitial(e.target.value)}
            maxLength={1}
            placeholder="비우면 이름의 첫 글자"
            autoComplete="off"
          />
        </Field>
      </FieldGroup>
      <DetailFields
        draft={form.detail}
        onChange={(patch) => form.setDetail({ ...form.detail, ...patch })}
      />
      {form.detailProblem && (
        <Text variant="caption" tone="destructive" role="alert">
          {form.detailProblem}
        </Text>
      )}
      {save.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {organizationErrorMessage(
            save.error,
            form.editing
              ? '고치지 못했어요. 다시 시도해 주세요'
              : '만들지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        block
        disabled={!form.valid || save.isPending}
      >
        {form.editing ? '적용하기' : '만들기'}
      </Button>
    </form>
  );
}

import { useId } from 'react';
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Icon,
  Input,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Text,
} from '@dearby/design-system';
import { KIND_LABELS, kindLabel, ProgramLogo } from '@/entities/program';
import type { ProgramKind } from '@/entities/program';
import { ParentPicker } from '@/features/edit-organization';
import { OrganizationPicker } from '@/features/edit-program';
import { errorMessage } from '@/shared/api';
import { LoadError, Section } from '@/shared/ui';
import type {
  OrganizationMode,
  SeriesChoice,
  SeriesKindMode,
  SeriesMode,
} from '../model/useSeriesChoice';

const SERIES_MODES = [
  'existing',
  'new',
] as const satisfies readonly SeriesMode[];
const SERIES_MODE_LABELS: Record<SeriesMode, string> = {
  existing: '있는 시리즈 고르기',
  new: '새 시리즈 만들기',
};
const ORGANIZATION_MODES = [
  'existing',
  'new',
] as const satisfies readonly OrganizationMode[];
const ORGANIZATION_MODE_LABELS: Record<OrganizationMode, string> = {
  existing: '있는 조직 고르기',
  new: '새 조직 만들기',
};
const KIND_MODES = [
  'PROGRAM',
  'EVENT',
] as const satisfies readonly SeriesKindMode[];
const KIND_MODE_LABELS: Record<SeriesKindMode, string> = {
  PROGRAM: '프로그램',
  EVENT: '이벤트',
};

/**
 * 시리즈(프로그램) 정하기 절: 이미 있는 시리즈를 찾아 고르거나, 그 자리에서 새 시리즈를 정한다
 * (여는 조직도 찾아 고르거나 새로 정한다). 새 조직 · 새 시리즈는 아래 활동을 저장할 때 만들어진다
 */
export function SeriesChooser({ choice }: { choice: SeriesChoice }) {
  const id = useId();
  const { made } = choice;
  return (
    <Section title="시리즈(프로그램)">
      <fieldset
        disabled={choice.running}
        className="flex min-w-0 flex-col gap-4"
      >
        <Segmented
          label="시리즈 정하는 방법"
          items={SERIES_MODES}
          value={choice.mode}
          labels={SERIES_MODE_LABELS}
          onChange={choice.setMode}
        />
        {choice.mode === 'existing' ? (
          <ExistingSeries choice={choice} id={id} />
        ) : (
          <NewSeries choice={choice} id={id} />
        )}
      </fieldset>
      {(made.organization || made.program) && (
        <div
          role="status"
          className="flex flex-col gap-1 rounded-lg bg-muted px-4 py-3"
        >
          <Text variant="control">이미 만들었어요</Text>
          <Text variant="caption" tone="muted">
            {[
              made.organization && `조직 ${made.organization.name}`,
              made.program && `시리즈 ${made.program.name}`,
            ]
              .filter(Boolean)
              .join(' · ')}
            . 다시 저장해도 같은 것을 또 만들지 않아요
          </Text>
        </div>
      )}
    </Section>
  );
}

function ExistingSeries({ choice, id }: { choice: SeriesChoice; id: string }) {
  const { existing } = choice;
  const selected = existing.selected;
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel
        id={`${id}-series-label`}
        htmlFor={`${id}-series`}
        className="px-4"
      >
        시리즈
      </FieldLabel>
      <Button
        id={`${id}-series`}
        type="button"
        variant="outline"
        size="lg"
        block
        aria-labelledby={`${id}-series-label ${id}-series`}
        aria-expanded={existing.open}
        className="justify-between font-normal"
        onClick={() => existing.setOpen(!existing.open)}
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-3">
            <ProgramLogo program={selected} />
            <span className="min-w-0 truncate">{selected.name}</span>
            <span className="shrink-0 text-caption text-muted-foreground">
              {kindLabel(selected.kind)}
            </span>
          </span>
        ) : (
          <span className="min-w-0 truncate">시리즈를 골라 주세요</span>
        )}
        <Icon name={existing.open ? 'chevronDown' : 'chevronRight'} size={16} />
      </Button>
      {existing.open && (
        <Command
          shouldFilter={false}
          className="max-h-80"
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            existing.setOpen(false);
            document.getElementById(`${id}-series`)?.focus();
          }}
        >
          <CommandInput
            autoFocus
            value={existing.query}
            onValueChange={existing.setQuery}
            placeholder="시리즈 이름"
            aria-label="시리즈 찾기"
            maxLength={100}
          />
          <CommandList aria-busy={existing.pending || undefined}>
            {existing.error ? (
              <LoadError message={existing.error} onRetry={existing.retry} />
            ) : existing.pending && existing.items.length === 0 ? (
              <div className="flex flex-col gap-2 p-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : (
              !existing.pending && (
                <CommandEmpty>찾는 시리즈가 없어요</CommandEmpty>
              )
            )}
            <CommandGroup>
              {existing.items.map((program) => (
                <CommandItem
                  key={program.id}
                  value={program.id}
                  onSelect={() => {
                    existing.select(program);
                    existing.setOpen(false);
                    document.getElementById(`${id}-series`)?.focus();
                  }}
                >
                  <ProgramLogo program={program} />
                  <span className="min-w-0 flex-1 break-words">
                    {program.name}
                    <span className="block text-caption text-muted-foreground">
                      {kindLabel(program.kind)}
                      {program.host && ` · ${program.host.name}`}
                    </span>
                  </span>
                  {selected?.id === program.id && (
                    <>
                      <Icon name="check" size={16} />
                      <span className="sr-only">(고름)</span>
                    </>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      )}
    </div>
  );
}

function NewSeries({ choice, id }: { choice: SeriesChoice; id: string }) {
  const { series, organization, made } = choice;
  const parentCandidates = organization.parentCandidates;
  return (
    <div className="flex flex-col gap-4">
      <fieldset
        disabled={made.program !== null}
        className="flex min-w-0 flex-col gap-4"
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>시리즈 이름</FieldLabel>
            <Input
              id={`${id}-name`}
              value={series.name}
              onChange={(e) => series.setName(e.target.value)}
              placeholder="SSAFY"
              maxLength={series.nameMax}
              autoComplete="off"
              aria-invalid={series.nameProblem !== null}
            />
          </Field>
        </FieldGroup>
        {series.nameProblem && (
          <FieldDescription className="-mt-2 px-4 text-destructive">
            {series.nameProblem}
          </FieldDescription>
        )}
        <div className="flex flex-col gap-1.5">
          <Text variant="caption" tone="muted" aria-hidden className="px-4">
            모드
          </Text>
          <Segmented
            label="모드"
            items={KIND_MODES}
            value={series.kindMode}
            labels={KIND_MODE_LABELS}
            onChange={series.setKindMode}
          />
        </div>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-kind`}>종류</FieldLabel>
            <Select
              // 빈 문자열이어야 종류를 비운 뒤에도 안내 글자가 다시 보인다
              value={series.kind ?? ''}
              onValueChange={(value) => series.setKind(value as ProgramKind)}
            >
              <SelectTrigger id={`${id}-kind`}>
                <SelectValue placeholder="종류를 골라 주세요" />
              </SelectTrigger>
              <SelectContent>
                {series.kinds.map((kind) => (
                  <SelectItem key={kind} value={kind}>
                    {KIND_LABELS[kind]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>
        <div className="flex flex-col gap-3">
          <Text variant="caption" tone="muted" aria-hidden className="px-4">
            여는 조직
          </Text>
          <Segmented
            label="여는 조직 정하는 방법"
            items={ORGANIZATION_MODES}
            value={organization.mode}
            labels={ORGANIZATION_MODE_LABELS}
            onChange={organization.setMode}
          />
          {organization.mode === 'existing' ? (
            <div className="flex flex-col gap-1.5">
              <FieldLabel
                id={`${id}-org-label`}
                htmlFor={`${id}-org`}
                className="px-4"
              >
                조직
              </FieldLabel>
              <OrganizationPicker
                id={`${id}-org`}
                labelId={`${id}-org-label`}
                selected={organization.picked}
                open={organization.picker.open}
                onOpenChange={organization.picker.setOpen}
                query={organization.picker.query}
                onQuery={organization.picker.setQuery}
                items={organization.picker.items}
                pending={organization.picker.pending}
                searched={organization.picker.searched}
                error={organization.picker.error}
                onRetry={organization.picker.retry}
                onSelect={organization.pick}
              />
            </div>
          ) : (
            <fieldset
              disabled={made.organization !== null}
              className="flex min-w-0 flex-col gap-4"
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor={`${id}-org-name`}>조직 이름</FieldLabel>
                  <Input
                    id={`${id}-org-name`}
                    value={organization.name}
                    onChange={(e) => organization.setName(e.target.value)}
                    placeholder="삼성전자"
                    maxLength={organization.nameMax}
                    autoComplete="off"
                    aria-invalid={organization.nameProblem !== null}
                  />
                </Field>
              </FieldGroup>
              {organization.nameProblem && (
                <FieldDescription className="-mt-2 px-4 text-destructive">
                  {organization.nameProblem}
                </FieldDescription>
              )}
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
                  selected={organization.parent}
                  search={organization.parentSearch}
                  onSearch={organization.setParentSearch}
                  results={parentCandidates.data}
                  pending={parentCandidates.isPending}
                  error={
                    parentCandidates.isError
                      ? errorMessage(
                          parentCandidates.error,
                          '조직 목록을 불러오지 못했어요',
                        )
                      : null
                  }
                  onSelect={organization.setParent}
                  onRetry={() => void parentCandidates.refetch()}
                />
              </div>
              <Text variant="caption" tone="muted" className="px-4">
                로고 · 브랜드 색 같은 나머지는 만든 뒤 조직 화면에서 고쳐요
              </Text>
            </fieldset>
          )}
        </div>
      </fieldset>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Field,
  FieldGroup,
  FieldLabel,
  Icon,
  Input,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  chainLabel,
  OrganizationLogo,
  useOrganizations,
} from '@/entities/organization';
import {
  createActivityFromRequests,
  pastRequestErrorMessage,
  useRefreshPastRequests,
  type PastActivityRequest,
} from '@/entities/past-activity-request';
import {
  KIND_GROUPS,
  KIND_LABELS,
  usePrograms,
  type ProgramKind,
} from '@/entities/program';
import { errorMessage } from '@/shared/api';
import { useDebouncedValue } from '@/shared/lib';
import { EditSheet, LoadError } from '@/shared/ui';
import { RequestSummary } from './RequestSummary';

const NAME_MAX = 100;
const URL_MAX = 500;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * 새 활동으로 만들어 잇기(서버 `POST /v1/past-activity-requests/activities`): 고른 요청들의 값(첫 요청 기준)으로 미리 채운 폼.
 * 활동은 바깥 신청(EXTERNAL)이고 기간은 시작 달 1일 ~ 끝 달 말일, 링크는 공식 링크다. 이미 있는 프로그램(시리즈)에 더하거나, 조직이 여는 공개 프로그램을 함께 만든다.
 * 만든 뒤 요청들을 "활동에 잇기"와 같이 잇는다(수집한 활동이라 회원들이 참가 확정이 된다)
 */
export function CreateActivity({
  requests,
  onDone,
}: {
  requests: PastActivityRequest[];
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title="새 활동으로 만들어 잇기"
      trigger={
        <Button type="button" size="sm">
          새 활동으로 만들기
        </Button>
      }
    >
      {open && (
        <CreateForm
          requests={requests}
          onDone={() => {
            setOpen(false);
            onDone();
          }}
        />
      )}
    </EditSheet>
  );
}

type Picked = { id: string; name: string } | null;

function CreateForm({
  requests,
  onDone,
}: {
  requests: PastActivityRequest[];
  onDone: () => void;
}) {
  const first = requests[0];
  const [name, setName] = useState(first?.name ?? '');
  const [kind, setKind] = useState<ProgramKind>(first?.kind ?? 'OTHER');
  const [from, setFrom] = useState(first?.from ?? '');
  const [to, setTo] = useState(first?.to ?? '');
  const [url, setUrl] = useState(first?.url ?? '');
  const [target, setTarget] = useState<'NEW' | 'EXISTING'>('NEW');
  const [programName, setProgramName] = useState(first?.name ?? '');
  const [program, setProgram] = useState<Picked>(null);
  const [organization, setOrganization] = useState<Picked>(
    first?.organization ?? null,
  );
  const refresh = useRefreshPastRequests();
  const link = url.trim();
  const problems = [
    ...(name.trim() === '' ? ['활동 이름을 적어 주세요'] : []),
    ...(!MONTH.test(from) ? ['시작 달을 yyyy-MM로 적어 주세요'] : []),
    ...(to && (!MONTH.test(to) || to < from)
      ? ['끝 달은 시작 달과 같거나 뒤인 yyyy-MM이어야 해요']
      : []),
    ...(link && (!link.startsWith('https://') || link.length > URL_MAX)
      ? ['링크는 https로 시작해요']
      : []),
    ...(target === 'EXISTING' && !program
      ? ['더할 프로그램을 골라 주세요']
      : []),
    ...(target === 'NEW' && !organization ? ['여는 조직을 골라 주세요'] : []),
  ];
  const create = useMutation({
    mutationFn: () =>
      createActivityFromRequests({
        requestIds: requests.map((request) => request.id),
        name: name.trim(),
        kind,
        from,
        to: to || null,
        url: link || null,
        ...(target === 'EXISTING'
          ? { programId: program?.id }
          : {
              organizationId: organization?.id,
              programName: programName.trim() || null,
            }),
      }),
    onSuccess: async (result) => {
      await refresh();
      toast(
        `${result.activity.name}을 만들어 ${requests.length}개 요청을 이었어요`,
      );
      onDone();
    },
    onError: () => void refresh(),
  });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (problems.length === 0 && !create.isPending) create.mutate();
      }}
    >
      <RequestSummary requests={requests} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="past-create-name">활동 이름</FieldLabel>
          <Input
            id="past-create-name"
            value={name}
            maxLength={NAME_MAX}
            autoComplete="off"
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="past-create-kind">종류</FieldLabel>
          <Select
            value={kind}
            onValueChange={(value) => setKind(value as ProgramKind)}
          >
            <SelectTrigger id="past-create-kind">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KIND_GROUPS.map((group) => (
                <SelectGroup key={group.label}>
                  <SelectLabel>{group.label}</SelectLabel>
                  {group.kinds.map((value) => (
                    <SelectItem key={value} value={value}>
                      {KIND_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="past-create-from">시작 달</FieldLabel>
            <Input
              id="past-create-from"
              type="month"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="past-create-to">끝 달(선택)</FieldLabel>
            <Input
              id="past-create-to"
              type="month"
              value={to}
              onChange={(event) => setTo(event.target.value)}
            />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="past-create-url">공식 링크(선택)</FieldLabel>
          <Input
            id="past-create-url"
            type="url"
            value={url}
            placeholder="https://"
            autoComplete="off"
            onChange={(event) => setUrl(event.target.value)}
          />
        </Field>
      </FieldGroup>

      <RadioGroup
        aria-label="프로그램"
        value={target}
        onValueChange={(value) => setTarget(value as 'NEW' | 'EXISTING')}
      >
        <label className="flex items-center gap-2 text-body">
          <RadioGroupItem value="NEW" />새 프로그램(시리즈)과 함께 만들기
        </label>
        <label className="flex items-center gap-2 text-body">
          <RadioGroupItem value="EXISTING" />
          이미 있는 프로그램(시리즈)에 더하기
        </label>
      </RadioGroup>
      {target === 'NEW' ? (
        <>
          <Field>
            <FieldLabel htmlFor="past-create-program">
              프로그램 이름(비우면 활동 이름)
            </FieldLabel>
            <Input
              id="past-create-program"
              value={programName}
              maxLength={NAME_MAX}
              autoComplete="off"
              onChange={(event) => setProgramName(event.target.value)}
            />
          </Field>
          <OrganizationSearch
            initialQuery={
              first?.organization?.name ?? first?.organizationName ?? ''
            }
            selected={organization}
            onSelect={setOrganization}
          />
        </>
      ) : (
        <ProgramSearch
          initialQuery={first?.name ?? ''}
          selected={program}
          onSelect={setProgram}
        />
      )}
      <Text variant="caption" tone="muted">
        활동은 바깥 신청(수집한 활동)으로 만들어지고, 요청한 회원들이 참가
        확정(요청이 수료면 본인 수료 기록)이 돼요
      </Text>
      {problems.length > 0 && (
        <Text variant="caption" tone="muted">
          {problems.join(' · ')}
        </Text>
      )}
      {create.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {pastRequestErrorMessage(create.error, '만들지 못했어요')}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        aria-disabled={problems.length > 0 || create.isPending}
        className="aria-disabled:opacity-50"
      >
        {requests.length}개 요청으로 활동 만들기
      </Button>
    </form>
  );
}

/** 여는 조직(확인된 조직)을 이름 검색으로 고른다 */
function OrganizationSearch({
  initialQuery,
  selected,
  onSelect,
}: {
  initialQuery: string;
  selected: Picked;
  onSelect: (organization: Picked) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const debounced = useDebouncedValue(query.trim());
  const search = useOrganizations(debounced, 0, 20);
  const items = search.data?.items ?? [];
  return (
    <div className="flex flex-col gap-2">
      <Text variant="caption" tone="muted">
        {selected ? `여는 조직: ${selected.name}` : '여는 조직을 골라 주세요'}
      </Text>
      <Command shouldFilter={false} className="max-h-60 rounded-md border">
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="조직 이름"
          aria-label="여는 조직 찾기"
          maxLength={100}
        />
        <CommandList aria-busy={search.isFetching || undefined}>
          {search.isError ? (
            <LoadError
              message={errorMessage(search.error, '조직을 찾지 못했어요')}
              onRetry={() => void search.refetch()}
            />
          ) : search.isPending ? (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : (
            <CommandEmpty>찾는 조직이 없어요</CommandEmpty>
          )}
          <CommandGroup>
            {items.map((organization) => (
              <CommandItem
                key={organization.id}
                value={organization.id}
                onSelect={() =>
                  onSelect({ id: organization.id, name: organization.name })
                }
              >
                <OrganizationLogo {...organization} />
                <span className="min-w-0 flex-1 break-words">
                  {chainLabel(organization.ancestorNames, organization.name)}
                </span>
                {selected?.id === organization.id && (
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
    </div>
  );
}

/** 활동을 더할 프로그램(시리즈)을 이름 검색으로 고른다 */
function ProgramSearch({
  initialQuery,
  selected,
  onSelect,
}: {
  initialQuery: string;
  selected: Picked;
  onSelect: (program: Picked) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const debounced = useDebouncedValue(query.trim());
  const search = usePrograms({
    page: 0,
    size: 20,
    q: debounced,
    host: null,
  });
  const items = search.data?.items ?? [];
  return (
    <div className="flex flex-col gap-2">
      <Text variant="caption" tone="muted">
        {selected
          ? `더할 프로그램: ${selected.name}`
          : '더할 프로그램을 골라 주세요'}
      </Text>
      <Command shouldFilter={false} className="max-h-60 rounded-md border">
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="프로그램 이름"
          aria-label="더할 프로그램 찾기"
          maxLength={100}
        />
        <CommandList aria-busy={search.isFetching || undefined}>
          {search.isError ? (
            <LoadError
              message={errorMessage(search.error, '프로그램을 찾지 못했어요')}
              onRetry={() => void search.refetch()}
            />
          ) : search.isPending ? (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : (
            <CommandEmpty>찾는 프로그램이 없어요</CommandEmpty>
          )}
          <CommandGroup>
            {items.map((program) => (
              <CommandItem
                key={program.id}
                value={program.id}
                onSelect={() =>
                  onSelect({ id: program.id, name: program.name })
                }
              >
                <span className="min-w-0 flex-1 break-words">
                  {program.name}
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
    </div>
  );
}

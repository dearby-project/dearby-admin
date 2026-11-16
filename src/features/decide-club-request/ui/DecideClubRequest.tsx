'use client';

import { useEffect, useState, type FormEvent } from 'react';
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
  RadioGroup,
  RadioGroupItem,
  Segmented,
  Skeleton,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import {
  clubRequestErrorMessage,
  decideClubRequest,
  useRefreshClubRequests,
  type ClubDecision,
  type ClubRequest,
} from '@/entities/club-request';
import {
  chainLabel,
  OrganizationLogo,
  useOrganization,
  useOrganizations,
} from '@/entities/organization';
import { ApiError, errorMessage } from '@/shared/api';
import { EditSheet, LoadError } from '@/shared/ui';

const CHOICES = ['APPROVE', 'REJECT'] as const;
const CHOICE_LABELS: Record<(typeof CHOICES)[number], string> = {
  APPROVE: '승인',
  REJECT: '거절',
};
export const REASON_MAX = 500;

/** 조직 이름(상위 사슬과 함께). 교내 동아리 요청의 대학처럼 id만 받은 조직에 쓴다 */
export function OrganizationNameById({ id }: { id: string }) {
  const organization = useOrganization(id);
  if (organization.isError) return <span>찾지 못한 조직</span>;
  if (!organization.data) return <Skeleton className="h-4 w-24" />;
  const { name, ancestors } = organization.data;
  return (
    <span>
      {chainLabel(
        ancestors.map((a) => a.name),
        name,
      )}
    </span>
  );
}

/**
 * 동아리 등록 요청 결정 시트(서버 "동아리 등록 요청"): 승인은 새 동아리 조직을 만들거나(요청의 대학 아래, 확인됨)
 * 이미 있는 동아리(kind CLUB)에 단다. 거절은 사유(500자, 선택)를 남긴다. 요청한 회원에게 알림은 가지 않는다
 */
export function DecideClubRequest({ request }: { request: ClubRequest }) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title="동아리 등록 요청 결정"
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${request.name} 요청 결정하기`}
        >
          결정하기
        </Button>
      }
    >
      {open && <DecideForm request={request} onDone={() => setOpen(false)} />}
    </EditSheet>
  );
}

function DecideForm({
  request,
  onDone,
}: {
  request: ClubRequest;
  onDone: () => void;
}) {
  const [choice, setChoice] = useState<(typeof CHOICES)[number]>('APPROVE');
  const [target, setTarget] = useState<'NEW' | 'EXISTING'>('NEW');
  const [club, setClub] = useState<{ id: string; name: string } | null>(null);
  const [reason, setReason] = useState('');
  const refresh = useRefreshClubRequests();
  const decision: ClubDecision =
    choice === 'APPROVE'
      ? {
          approved: true,
          ...(target === 'EXISTING' && club && { organizationId: club.id }),
        }
      : {
          approved: false,
          ...(reason.trim() && { reason: reason.trim() }),
        };
  const problems = [
    ...(choice === 'APPROVE' && target === 'EXISTING' && !club
      ? ['달 동아리를 골라 주세요']
      : []),
    ...(choice === 'REJECT' && reason.trim().length > REASON_MAX
      ? [`사유는 ${REASON_MAX}자까지예요`]
      : []),
  ];
  const decide = useMutation({
    mutationFn: () => decideClubRequest(request.id, decision),
    onSuccess: async () => {
      await refresh();
      toast(
        choice === 'APPROVE'
          ? `${request.name} 요청을 승인했어요`
          : `${request.name} 요청을 거절했어요`,
      );
      onDone();
    },
    onError: (error) => {
      // 다른 운영자가 먼저 결정했을 수 있다
      if (error instanceof ApiError && error.code === 'CLUB_REQUEST_DECIDED')
        void refresh();
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (problems.length === 0 && !decide.isPending) decide.mutate();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <dl className="flex flex-col gap-2 rounded-md border border-border px-4 py-3 text-body">
        <div className="flex flex-col">
          <dt className="text-caption text-muted-foreground">이름</dt>
          <dd className="break-words font-semibold">{request.name}</dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-caption text-muted-foreground">
            교내 동아리면 대학
          </dt>
          <dd>
            {request.parentOrganizationId ? (
              <OrganizationNameById id={request.parentOrganizationId} />
            ) : (
              '없음(연합 · 교외 동아리)'
            )}
          </dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-caption text-muted-foreground">공식 링크</dt>
          <dd className="break-all">
            <a
              href={request.officialUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="underline"
            >
              {request.officialUrl}
            </a>
          </dd>
        </div>
        {request.description && (
          <div className="flex flex-col">
            <dt className="text-caption text-muted-foreground">소개</dt>
            <dd className="whitespace-pre-wrap break-words">
              {request.description}
            </dd>
          </div>
        )}
      </dl>
      <Segmented
        label="결정"
        items={CHOICES}
        value={choice}
        labels={CHOICE_LABELS}
        onChange={setChoice}
      />
      {choice === 'APPROVE' ? (
        <div className="flex flex-col gap-3">
          <RadioGroup
            aria-label="승인하면"
            value={target}
            onValueChange={(value) => setTarget(value as 'NEW' | 'EXISTING')}
          >
            <label className="flex items-center gap-2 text-body">
              <RadioGroupItem value="NEW" />새 동아리 조직으로 만들기
            </label>
            <label className="flex items-center gap-2 text-body">
              <RadioGroupItem value="EXISTING" />
              이미 등록된 동아리에 달기
            </label>
          </RadioGroup>
          <Text variant="caption" tone="muted">
            {target === 'NEW'
              ? '요청의 이름으로 확인된 동아리 조직을 만들어요. 교내 동아리면 그 대학 아래에 둬요'
              : '같은 동아리가 이미 있으면 그 조직을 요청에 달아요(새로 만들지 않아요)'}
          </Text>
          {target === 'EXISTING' && (
            <ClubPicker
              initialQuery={request.name}
              selected={club}
              onSelect={setClub}
            />
          )}
        </div>
      ) : (
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="club-reason">거절 사유(선택)</FieldLabel>
            <Textarea
              id="club-reason"
              value={reason}
              rows={4}
              maxLength={REASON_MAX}
              placeholder="요청한 회원이 내 요청 목록에서 봐요"
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
        </FieldGroup>
      )}
      <Text variant="caption" tone="muted">
        결정하면 되돌릴 수 없어요. 요청한 회원에게 알림은 가지 않아요(내 요청
        목록에서 봐요)
      </Text>
      {problems.length > 0 && (
        <Text variant="caption" tone="muted">
          {problems.join(' · ')}
        </Text>
      )}
      {decide.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {clubRequestErrorMessage(decide.error, '결정하지 못했어요')}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        variant={choice === 'REJECT' ? 'destructive-fill' : 'default'}
        aria-disabled={problems.length > 0 || decide.isPending}
        className="aria-disabled:opacity-50"
      >
        {choice === 'APPROVE' ? '승인하기' : '거절하기'}
      </Button>
    </form>
  );
}

/** 이미 있는 동아리(kind CLUB, 확인됨)를 서버 이름 검색으로 찾는다(입력을 0.25초 멈추면) */
function ClubPicker({
  initialQuery,
  selected,
  onSelect,
}: {
  initialQuery: string;
  selected: { id: string; name: string } | null;
  onSelect: (club: { id: string; name: string }) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [debounced, setDebounced] = useState(initialQuery.trim());
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const search = useOrganizations(debounced, 0, 20, { kind: 'CLUB' });
  const items = search.data?.items ?? [];
  return (
    <Command shouldFilter={false} className="max-h-72 rounded-md border">
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="동아리 이름"
        aria-label="달 동아리 찾기"
        maxLength={100}
      />
      <CommandList aria-busy={search.isFetching || undefined}>
        {search.isError ? (
          <LoadError
            message={errorMessage(search.error, '동아리를 찾지 못했어요')}
            onRetry={() => void search.refetch()}
          />
        ) : search.isPending ? (
          <div className="flex flex-col gap-2 p-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : (
          <CommandEmpty>찾는 동아리가 없어요</CommandEmpty>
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
  );
}

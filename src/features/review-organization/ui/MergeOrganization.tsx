'use client';

import { useState, type ReactNode } from 'react';
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Icon,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  chainLabel,
  mergeOrganization,
  OrganizationName,
  useOrganizationSearch,
  type OrganizationPage,
  type OrganizationListItem,
  type OrganizationSummary,
  organizationErrorMessage,
} from '@/entities/organization';
import { errorMessage } from '@/shared/api';
import { useDebouncedValue } from '@/shared/lib';
import { DetailList, EditSheet, LoadError, LoadingRegion } from '@/shared/ui';
import { useOrganizationAction } from '../model/action';

/**
 * 다른 조직으로 합치기(DELETE ?mergeInto=): 대상 조직을 고르면 합칠 조직 · 대상을 보이고 "합치기"로 보낸다.
 * 대상은 확인된 조직과 다른 미확인 조직 모두다. 합치면 이 조직을 고른 현직업이 대상의 것으로 바뀌고 이 조직은 지워진다
 */
export function MergeOrganization({
  organization,
  trigger,
  onGone,
}: {
  organization: OrganizationSummary;
  trigger: ReactNode;
  /** 합친 뒤 부른다. 상세 화면이 목록으로 돌아가는 데 쓴다(주면 이 조직의 상세는 다시 받지 않는다) */
  onGone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <EditSheet
      open={open}
      onOpenChange={setOpen}
      title="다른 조직으로 합치기"
      trigger={trigger}
    >
      <MergeForm
        organization={organization}
        onGone={onGone}
        onDone={() => {
          setOpen(false);
          onGone?.();
        }}
      />
    </EditSheet>
  );
}

function MergeForm({
  organization,
  onDone,
  onGone,
}: {
  organization: OrganizationSummary;
  onDone: () => void;
  onGone?: () => void;
}) {
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search);
  // 대상은 확인된 조직과 다른 미확인 조직 모두: 서버 이름 검색을 둘 다 부른다
  const verified = useOrganizationSearch(q, true);
  const unverified = useOrganizationSearch(q, false);
  const [target, setTarget] = useState<{
    item: OrganizationListItem;
    verified: boolean;
  } | null>(null);
  const merge = useOrganizationAction(
    () => mergeOrganization(organization.id, target!.item.id),
    '조직을 합쳤어요',
    onDone,
    onGone && organization.id,
  );

  const groups: {
    heading: string;
    isVerified: boolean;
    query: typeof verified;
    items: OrganizationListItem[];
  }[] = [
    {
      heading: '확인된 조직',
      isVerified: true,
      query: verified,
      items: verified.data?.items ?? [],
    },
    {
      heading: '미확인 조직',
      isVerified: false,
      query: unverified,
      items: (unverified.data?.items ?? []).filter(
        (item) => item.id !== organization.id,
      ),
    },
  ];
  const pending = verified.isPending || unverified.isPending;
  const failed = verified.error ?? unverified.error;
  const empty =
    !pending && !failed && groups.every((group) => group.items.length === 0);
  const more = groups
    .map((group) => group.query.data)
    .some((page: OrganizationPage | undefined) =>
      page ? page.totalCount > page.items.length : false,
    );

  return (
    <div className="flex flex-col gap-4">
      <LoadingRegion loading={pending}>
        {pending ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        ) : failed ? (
          <LoadError
            message={errorMessage(failed, '조직 목록을 불러오지 못했어요')}
            onRetry={() => {
              void verified.refetch();
              void unverified.refetch();
            }}
          />
        ) : (
          <Command shouldFilter={false} className="max-h-80">
            <CommandInput
              autoFocus
              placeholder="대상 조직 이름"
              aria-label="대상 조직 찾기"
              value={search}
              onValueChange={setSearch}
              maxLength={100}
            />
            <CommandList>
              {empty && <CommandEmpty>찾는 조직이 없어요</CommandEmpty>}
              {groups.map(
                (group) =>
                  group.items.length > 0 && (
                    <CommandGroup key={group.heading} heading={group.heading}>
                      {group.items.map((item) => (
                        <CommandItem
                          key={item.id}
                          value={item.id}
                          onSelect={() =>
                            setTarget({ item, verified: group.isVerified })
                          }
                        >
                          <span className="min-w-0 flex-1">
                            <OrganizationName
                              name={item.name}
                              ancestorNames={item.ancestorNames}
                              isBusinessGroup={item.isBusinessGroup}
                              region={item.region}
                            />
                          </span>
                          {target?.item.id === item.id && (
                            <>
                              <Icon name="check" />
                              <span className="sr-only">(고름)</span>
                            </>
                          )}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ),
              )}
            </CommandList>
          </Command>
        )}
      </LoadingRegion>
      {more && (
        <Text variant="caption" tone="muted" className="px-4">
          결과가 많아 앞쪽만 보여요. 이름을 더 입력하면 좁혀져요
        </Text>
      )}
      {target && (
        <DetailList
          items={[
            { label: '합칠 조직', value: organization.name },
            {
              label: '대상',
              value: `${chainLabel(target.item.ancestorNames, target.item.name)} (${
                target.verified ? '확인됨' : '미확인'
              })`,
            },
          ]}
        />
      )}
      <Text variant="caption" tone="muted" className="px-4">
        합치면 이 조직을 고른 현직업이 대상 조직으로 바뀌고 이 조직은 지워져요.
        되돌릴 수 없어요
      </Text>
      {merge.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {organizationErrorMessage(
            merge.error,
            '합치지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      <Button
        type="button"
        variant="destructive-fill"
        size="lg"
        block
        disabled={!target || merge.isPending}
        onClick={() => merge.mutate()}
      >
        합치기
      </Button>
    </div>
  );
}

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
  mergeOrganization,
  useMergeTargets,
  useOrganization,
  type OrganizationSummary,
  organizationErrorMessage,
} from '@/entities/organization';
import { errorMessage } from '@/shared/api';
import { DetailList, EditSheet, LoadError, LoadingRegion } from '@/shared/ui';
import { useOrganizationAction } from '../model/action';

// 서버에 이름 검색이 없어 받은 목록을 브라우저에서 거른다: 이름에 넣은 글자가 들어 있으면(대소문자 무시) 남긴다.
// cmdk 기본 거르기(흩어진 글자 맞춤)는 엉뚱한 조직까지 남겨 쓰지 않는다
const containsName = (_value: string, search: string, keywords?: string[]) =>
  keywords?.some((name) =>
    name.toLowerCase().includes(search.trim().toLowerCase()),
  )
    ? 1
    : 0;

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
  const targets = useMergeTargets();
  const [target, setTarget] = useState<OrganizationSummary | null>(null);
  // 고른 대상의 상위 조직 경로(이름이 같은 확인된 조직을 가리려고). 받기 전에는 합치기를 누를 수 없다
  const detail = useOrganization(target?.id ?? null);
  const merge = useOrganizationAction(
    () => mergeOrganization(organization.id, target!.id),
    '조직을 합쳤어요',
    onDone,
    onGone && organization.id,
  );

  const groups = targets.data && [
    { heading: '확인된 조직', ...targets.data.verified },
    {
      heading: '미확인 조직',
      items: targets.data.unverified.items.filter(
        (item) => item.id !== organization.id,
      ),
      truncated: targets.data.unverified.truncated,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <LoadingRegion loading={targets.isPending}>
        {targets.isPending ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        ) : targets.isError ? (
          <LoadError
            message={errorMessage(
              targets.error,
              '조직 목록을 불러오지 못했어요',
            )}
            onRetry={() => void targets.refetch()}
          />
        ) : (
          <Command filter={containsName} className="max-h-80">
            <CommandInput
              autoFocus
              placeholder="대상 조직 이름"
              aria-label="대상 조직 찾기"
            />
            <CommandList>
              <CommandEmpty>찾는 조직이 없어요</CommandEmpty>
              {groups?.map(
                (group) =>
                  group.items.length > 0 && (
                    <CommandGroup key={group.heading} heading={group.heading}>
                      {group.items.map((item) => (
                        <CommandItem
                          key={item.id}
                          value={item.id}
                          keywords={[item.name]}
                          onSelect={() => setTarget(item)}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {item.name}
                          </span>
                          {target?.id === item.id && (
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
      {groups?.some((group) => group.truncated) && (
        <Text variant="caption" tone="muted" className="px-4">
          조직이 많아 앞의 1000개까지만 불러왔어요
        </Text>
      )}
      {target && (
        <DetailList
          items={[
            { label: '합칠 조직', value: organization.name },
            {
              label: '대상',
              value: detail.data
                ? `${[...detail.data.ancestors, detail.data]
                    .map((item) => item.name)
                    .join(
                      ' › ',
                    )} (${detail.data.verified ? '확인됨' : '미확인'})`
                : detail.isError
                  ? errorMessage(detail.error, '대상 조직을 불러오지 못했어요')
                  : target.name,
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
        disabled={!detail.isSuccess || merge.isPending}
        onClick={() => merge.mutate()}
      >
        합치기
      </Button>
    </div>
  );
}

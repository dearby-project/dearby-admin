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
  Icon,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  labelOf,
  RECRUITMENT_STATUS_LABELS,
  useActivities,
} from '@/entities/activity';
import {
  linkRequests,
  pastRequestErrorMessage,
  useRefreshPastRequests,
  type PastActivityRequest,
} from '@/entities/past-activity-request';
import { kindLabel } from '@/entities/program';
import { errorMessage } from '@/shared/api';
import { useDebouncedValue } from '@/shared/lib';
import { EditSheet, LoadError } from '@/shared/ui';
import { RequestSummary } from './RequestSummary';

/**
 * 이미 있는 활동에 잇기(서버 `POST /v1/past-activity-requests/links`): 고른 요청들(같은 활동에 대한 여러 회원의 요청)을 검색해 고른 활동 하나에 한꺼번에 잇는다.
 * 요청마다 그 회원이 "참여했어요"를 누른 것과 같다: 수집한 활동이면 참가 확정(+ 요청이 수료면 수료 본인 기록), 호스트가 연 활동이면 호스트에게 참여 확인 요청.
 * 하나라도 걸리면 아무것도 잇지 않는다. 반려한 요청도 이을 수 있다
 */
export function LinkRequests({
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
      title="이미 있는 활동에 잇기"
      trigger={
        <Button type="button" variant="outline" size="sm">
          활동에 잇기
        </Button>
      }
    >
      {open && (
        <LinkForm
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

function LinkForm({
  requests,
  onDone,
}: {
  requests: PastActivityRequest[];
  onDone: () => void;
}) {
  const [query, setQuery] = useState(requests[0]?.name ?? '');
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(
    null,
  );
  const debounced = useDebouncedValue(query.trim());
  const search = useActivities({
    page: 0,
    size: 20,
    q: debounced,
    status: null,
    programId: null,
    host: null,
    includeEnded: true,
  });
  const refresh = useRefreshPastRequests();
  const link = useMutation({
    mutationFn: () =>
      linkRequests(
        requests.map((request) => request.id),
        picked?.id ?? '',
      ),
    onSuccess: async () => {
      await refresh();
      toast(`${requests.length}개 요청을 ${picked?.name}에 이었어요`);
      onDone();
    },
    onError: () => void refresh(),
  });
  const items = search.data?.items ?? [];
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (picked && !link.isPending) link.mutate();
      }}
    >
      <RequestSummary requests={requests} />
      <Command shouldFilter={false} className="max-h-72 rounded-md border">
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="활동 · 프로그램 이름"
          aria-label="이을 활동 찾기"
          maxLength={100}
        />
        <CommandList aria-busy={search.isFetching || undefined}>
          {search.isError ? (
            <LoadError
              message={errorMessage(search.error, '활동을 찾지 못했어요')}
              onRetry={() => void search.refetch()}
            />
          ) : search.isPending ? (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : (
            <CommandEmpty>찾는 활동이 없어요</CommandEmpty>
          )}
          <CommandGroup>
            {items.map((activity) => (
              <CommandItem
                key={activity.id}
                value={activity.id}
                onSelect={() =>
                  setPicked({ id: activity.id, name: activity.name })
                }
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="break-words">{activity.name}</span>
                  <Text as="span" variant="caption" tone="muted">
                    {[
                      activity.program.name,
                      kindLabel(activity.program.kind),
                      labelOf(
                        RECRUITMENT_STATUS_LABELS,
                        activity.recruitmentStatus,
                      ),
                    ].join(' · ')}
                  </Text>
                </span>
                {picked?.id === activity.id && (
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
      <Text variant="caption" tone="muted">
        수집한 활동이면 회원들이 참가 확정(요청이 수료면 본인 수료 기록)이 되고,
        호스트가 연 활동이면 호스트에게 참여 확인 요청이 가요. 하나라도 이을 수
        없으면 아무것도 잇지 않아요
      </Text>
      {link.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {pastRequestErrorMessage(link.error, '잇지 못했어요')}
        </Text>
      )}
      <Button
        type="submit"
        size="lg"
        aria-disabled={!picked || link.isPending}
        className="aria-disabled:opacity-50"
      >
        {picked ? `${requests.length}개 요청 잇기` : '이을 활동을 골라 주세요'}
      </Button>
    </form>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Segmented,
  Skeleton,
  Text,
  toast,
} from '@dearby/design-system';
import {
  labelOf,
  RECRUITMENT_STATUS_LABELS,
  relatedErrorMessage,
  useActivities,
  useRelatedActivity,
  useUpdateRelatedActivity,
  type RelatedActivity,
  type RelatedTarget,
} from '@/entities/activity';
import { ProgramLogo, usePrograms } from '@/entities/program';
import { errorMessage } from '@/shared/api';
import { ConfirmDialog, LoadError, Section } from '@/shared/ui';

const KINDS = ['ACTIVITY', 'SERIES'] as const;
const KIND_LABELS: Record<(typeof KINDS)[number], string> = {
  ACTIVITY: '활동(회차)',
  SERIES: '시리즈',
};

/**
 * 관련 활동(활동 편집 안의 절, 서버 활동 API "관련 활동"). 활동 하나나 시리즈(프로그램) 하나를 검색해 고르고 지운다.
 * 활동 본문과 따로 된 주소라 고르면 바로 저장된다. 신청 자격 제한은 서버가 아직 받지 않아 두지 않는다
 */
export function RelatedSection({
  activityId,
  programId,
}: {
  activityId: string;
  programId: string;
}) {
  const related = useRelatedActivity(activityId);
  const update = useUpdateRelatedActivity(activityId);
  const [picking, setPicking] = useState(false);
  const [removing, setRemoving] = useState(false);
  const choose = useMutation({
    mutationFn: (target: RelatedTarget) => update.set(target),
    onSuccess: () => {
      toast('관련 활동을 골랐어요');
      setPicking(false);
    },
  });
  const remove = useMutation({
    mutationFn: () => update.remove(),
    onSuccess: () => {
      toast('관련 활동을 지웠어요');
      setRemoving(false);
    },
  });

  return (
    <Section
      title="관련 활동"
      actions={
        related.data !== undefined && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={picking}
              aria-label={
                picking
                  ? '관련 활동 고르기 닫기'
                  : related.data
                    ? '관련 활동 바꾸기'
                    : '관련 활동 고르기'
              }
              onClick={() => {
                setPicking((v) => !v);
                choose.reset();
              }}
            >
              {picking ? '고르기 닫기' : related.data ? '바꾸기' : '고르기'}
            </Button>
            {related.data && (
              <ConfirmDialog
                open={removing}
                onOpenChange={(open) => {
                  setRemoving(open);
                  if (open) remove.reset();
                }}
                trigger={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-destructive"
                    aria-label="관련 활동 지우기"
                  >
                    지우기
                  </Button>
                }
                title="관련 활동 지우기"
                message={`${targetName(related.data)}\n연결만 끊고 두 활동은 그대로 남아요`}
                action="지우기"
                variant="default"
                pending={remove.isPending}
                error={
                  remove.isError
                    ? relatedErrorMessage(remove.error, '지우지 못했어요')
                    : null
                }
                onConfirm={() => remove.mutate()}
              />
            )}
          </>
        )
      }
    >
      <Text variant="caption" tone="muted" className="px-1">
        이 활동이 딸린 다른 활동(회차) 하나나 시리즈 하나를 골라요. 시리즈를
        고르면 그 시리즈의 모든 회차에 보여요. 신청 · 선발에는 영향이 없고,
        고르면 바로 저장돼요(활동 저장과 따로)
      </Text>
      {related.isError ? (
        <LoadError
          message={relatedErrorMessage(
            related.error,
            '관련 활동을 불러오지 못했어요',
          )}
          onRetry={() => void related.refetch()}
        />
      ) : related.data === undefined ? (
        <Skeleton className="h-12 w-full" />
      ) : related.data ? (
        <Current related={related.data} />
      ) : (
        <Text variant="body" tone="muted" className="px-1">
          고른 관련 활동이 없어요
        </Text>
      )}
      {picking && (
        <Picker
          activityId={activityId}
          programId={programId}
          pending={choose.isPending}
          onPick={(target) => choose.mutate(target)}
        />
      )}
      {choose.isError && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="px-1"
        >
          {relatedErrorMessage(choose.error, '고르지 못했어요')}
        </Text>
      )}
    </Section>
  );
}

const targetName = (related: RelatedActivity) =>
  related.kind === 'ACTIVITY' && related.activity
    ? `${related.series.name} · ${related.activity.name}`
    : related.series.name;

/** 지금 고른 관련 활동 */
function Current({ related }: { related: RelatedActivity }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border p-3">
      <ProgramLogo program={related.series} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            {related.kind === 'ACTIVITY' ? '활동(회차)' : '시리즈'}
          </Badge>
          <Text as="span" variant="control" className="break-words">
            {targetName(related)}
          </Text>
        </div>
        {related.kind === 'SERIES' && (
          <Text variant="caption" tone="muted">
            {related.activity
              ? `지금 회차: ${related.activity.name} (${labelOf(RECRUITMENT_STATUS_LABELS, related.activity.recruitmentStatus)})`
              : '지금 회차 없음'}
          </Text>
        )}
        <Text variant="caption" tone="muted">
          {related.sameHost
            ? '같은 호스트라 그 활동의 일부로 보여요'
            : '다른 호스트라 "회원이 연 활동"으로 보이고, 그 활동의 호스트가 운영하지 않는다고 함께 적혀요'}
        </Text>
      </div>
    </div>
  );
}

/** 활동이나 시리즈를 서버 이름 검색으로 찾아 고른다(입력을 0.25초 멈추면 찾는다) */
function Picker({
  activityId,
  programId,
  pending,
  onPick,
}: {
  activityId: string;
  programId: string;
  pending: boolean;
  onPick: (target: RelatedTarget) => void;
}) {
  const [kind, setKind] = useState<(typeof KINDS)[number]>('ACTIVITY');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const activities = useActivities({
    page: 0,
    size: 20,
    q: kind === 'ACTIVITY' ? debounced : '',
    status: null,
    programId: null,
    host: null,
  });
  const programs = usePrograms({
    page: 0,
    size: 20,
    q: debounced,
    host: null,
    enabled: kind === 'SERIES',
  });
  const search = kind === 'ACTIVITY' ? activities : programs;
  const total = search.data?.totalCount ?? 0;
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <Segmented
        label="고를 대상"
        items={KINDS}
        value={kind}
        labels={KIND_LABELS}
        onChange={setKind}
      />
      <Command shouldFilter={false} className="max-h-96 rounded-md border">
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder={
            kind === 'ACTIVITY' ? '활동 이름' : '시리즈(프로그램) 이름'
          }
          aria-label={kind === 'ACTIVITY' ? '활동 찾기' : '시리즈 찾기'}
          maxLength={100}
        />
        <CommandList aria-busy={search.isFetching || pending || undefined}>
          {search.isError ? (
            <LoadError
              message={errorMessage(search.error, '찾지 못했어요')}
              onRetry={() => void search.refetch()}
            />
          ) : search.isPending ? (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-6 w-full" />
              ))}
            </div>
          ) : (
            <CommandEmpty>
              {kind === 'ACTIVITY'
                ? '찾는 활동이 없어요'
                : '찾는 시리즈가 없어요'}
            </CommandEmpty>
          )}
          <CommandGroup>
            {kind === 'ACTIVITY'
              ? activities.data?.items.map((activity) => {
                  const self = activity.id === activityId;
                  return (
                    <CommandItem
                      key={activity.id}
                      value={activity.id}
                      disabled={self || pending}
                      onSelect={() => onPick({ activityId: activity.id })}
                    >
                      <ProgramLogo program={activity.program} />
                      <span className="min-w-0 flex-1 break-words">
                        {`${activity.program.name} · ${activity.name}`}
                      </span>
                      <span className="text-caption text-muted-foreground">
                        {self
                          ? '이 활동'
                          : labelOf(
                              RECRUITMENT_STATUS_LABELS,
                              activity.recruitmentStatus,
                            )}
                      </span>
                    </CommandItem>
                  );
                })
              : programs.data?.items.map((program) => {
                  const own = program.id === programId;
                  return (
                    <CommandItem
                      key={program.id}
                      value={program.id}
                      disabled={own || pending}
                      onSelect={() => onPick({ programId: program.id })}
                    >
                      <ProgramLogo program={program} />
                      <span className="min-w-0 flex-1 break-words">
                        {program.name}
                      </span>
                      {own && (
                        <span className="text-caption text-muted-foreground">
                          이 활동의 시리즈
                        </span>
                      )}
                    </CommandItem>
                  );
                })}
          </CommandGroup>
        </CommandList>
      </Command>
      {total > 20 && (
        <Text variant="caption" tone="muted">
          {`${total}개 가운데 앞 20개예요. 이름을 더 넣어 주세요`}
        </Text>
      )}
    </div>
  );
}

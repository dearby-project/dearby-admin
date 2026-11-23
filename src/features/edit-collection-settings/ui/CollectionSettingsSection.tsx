'use client';

import { useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  Skeleton,
  Switch,
  Text,
  Textarea,
  toast,
} from '@dearby/design-system';
import {
  collectionErrorMessage,
  itemCountsText,
  requestCollection,
  RunStatusBadge,
  saveCollectionSettings,
  useCollectionOverview,
  useCollectionSettings,
  useRefreshCollection,
  type CollectionRun,
  type CollectionSettings,
} from '@/entities/collection';
import { formatDateTime } from '@/shared/lib';
import { LoadError, Section, SectionError } from '@/shared/ui';
import {
  INTERVAL_MAX,
  INTERVAL_MIN,
  SOURCE_URL_MAX,
  settingsProblems,
  toDraft,
  toInput,
  type SettingsDraft,
} from '../lib/draft';

/**
 * 시리즈 상세의 "자동 수집" 구역: 켜기 · 주기 · 출처 · 확인 없이 공개를 저장하고, 지금 수집하기를 누르고,
 * 마지막 실행 · 확인 대기 수와 그 시리즈의 결과 · 실행 기록 · 지침으로 가는 링크를 보인다
 */
export function CollectionSettingsSection({
  programId,
}: {
  programId: string;
}) {
  const settings = useCollectionSettings(programId);
  const overview = useCollectionOverview();
  const row = overview.data?.find((item) => item.programId === programId);
  return (
    <div className="mt-8">
      <Section title="자동 수집">
        {settings.data ? (
          // 저장해서 서버 값이 바뀌면 입력을 그 값으로 다시 채운다
          <SettingsForm
            key={settings.data.updatedAt ?? 'new'}
            programId={programId}
            settings={settings.data}
            lastRun={row?.lastRun ?? null}
            pendingCount={row?.pendingCount ?? 0}
          />
        ) : settings.isError ? (
          <LoadError
            message={collectionErrorMessage(
              settings.error,
              '자동 수집 설정을 불러오지 못했어요',
            )}
            onRetry={() => void settings.refetch()}
          />
        ) : (
          <Skeleton className="h-40 w-full" />
        )}
      </Section>
    </div>
  );
}

function SettingsForm({
  programId,
  settings,
  lastRun,
  pendingCount,
}: {
  programId: string;
  settings: CollectionSettings;
  lastRun: CollectionRun | null;
  pendingCount: number;
}) {
  const id = useId();
  const refresh = useRefreshCollection();
  const saved = toDraft(settings);
  const [draft, setDraft] = useState<SettingsDraft>(saved);
  const [touched, setTouched] = useState(false);
  const problems = settingsProblems(draft);
  const invalid = problems.interval !== null || problems.sources !== null;
  const set = <K extends keyof SettingsDraft>(
    key: K,
    value: SettingsDraft[K],
  ) => setDraft((current) => ({ ...current, [key]: value }));

  const save = useMutation({
    mutationFn: () => saveCollectionSettings(programId, toInput(draft)),
    onSuccess: async () => {
      await refresh();
      toast('자동 수집 설정을 저장했어요');
    },
  });
  const request = useMutation({
    mutationFn: () => requestCollection(programId),
    onSuccess: async () => {
      await refresh();
      toast('수집을 요청했어요. 배치가 다음 확인 때 가져가요');
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!invalid) save.mutate();
  };

  const query = `programId=${programId}`;
  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex items-center gap-2 text-body">
          <Switch
            checked={draft.enabled}
            onCheckedChange={(on) => set('enabled', on)}
          />
          수집 켜기
        </label>
        <Field>
          <FieldLabel htmlFor={`${id}-interval`}>
            주기(일, {INTERVAL_MIN}~{INTERVAL_MAX})
          </FieldLabel>
          <Input
            id={`${id}-interval`}
            type="number"
            inputMode="numeric"
            min={INTERVAL_MIN}
            max={INTERVAL_MAX}
            value={draft.interval}
            onChange={(e) => set('interval', e.target.value)}
            aria-invalid={touched && problems.interval !== null}
            aria-describedby={`${id}-interval-help`}
            className="border border-border max-w-40"
          />
          <FieldDescription
            id={`${id}-interval-help`}
            className={
              touched && problems.interval ? 'px-4 text-destructive' : 'px-4'
            }
          >
            {touched && problems.interval
              ? problems.interval
              : '마지막 성공한 수집에서 이만큼 지나면 다시 수집해요'}
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-sources`}>
            출처 주소(한 줄에 하나, https, {SOURCE_URL_MAX}개까지)
          </FieldLabel>
          <Textarea
            className="border border-border"
            id={`${id}-sources`}
            value={draft.sources}
            onChange={(e) => set('sources', e.target.value)}
            rows={4}
            spellCheck={false}
            autoComplete="off"
            placeholder="https://example.com/recruit"
            aria-invalid={touched && problems.sources !== null}
            aria-describedby={`${id}-sources-help`}
          />
          <FieldDescription
            id={`${id}-sources-help`}
            className={
              touched && problems.sources ? 'px-4 text-destructive' : 'px-4'
            }
          >
            {touched && problems.sources
              ? problems.sources
              : '같은 주소는 하나로 합쳐서 저장해요'}
          </FieldDescription>
        </Field>
        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-2 text-body">
            <Switch
              checked={draft.autoPublish}
              onCheckedChange={(on) => set('autoPublish', on)}
            />
            확인 없이 공개
          </label>
          <Text variant="caption" tone="muted" className="px-1">
            켜면 새 기수를 운영자가 확인하기 전에 바로 활동으로 만들어요. 끄면
            확인 대기로 남아요
          </Text>
        </div>
        <SectionError
          message={
            save.isError
              ? collectionErrorMessage(save.error, '다시 시도해 주세요')
              : null
          }
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" variant="mint" disabled={save.isPending}>
            {save.isPending ? '저장하는 중' : '저장'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={request.isPending}
            onClick={() => {
              request.reset();
              request.mutate();
            }}
          >
            지금 수집하기
          </Button>
        </div>
        {request.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {collectionErrorMessage(request.error, '수집을 요청하지 못했어요')}
          </Text>
        )}
        {settings.requestedAt && (
          <Text variant="caption" tone="muted">
            {formatDateTime(settings.requestedAt)}에 수집을 요청했어요. 배치가
            가져가기를 기다리는 중이에요
          </Text>
        )}
      </form>

      <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-md border border-border px-4 py-3 text-body">
        <dt className="text-muted-foreground">마지막 실행</dt>
        <dd>
          {lastRun ? (
            <span className="flex flex-wrap items-center gap-2">
              <RunStatusBadge status={lastRun.status} />
              <span>{formatDateTime(lastRun.startedAt)}</span>
              <span className="text-muted-foreground">
                찾음 {lastRun.foundCount} · 올림 {lastRun.uploadedCount} · 거절{' '}
                {lastRun.rejectedCount}
              </span>
              {itemCountsText(lastRun.itemCounts) && (
                <span className="basis-full text-caption text-muted-foreground">
                  {itemCountsText(lastRun.itemCounts)}
                </span>
              )}
            </span>
          ) : (
            '아직 실행하지 않았어요'
          )}
        </dd>
        <dt className="text-muted-foreground">확인 대기</dt>
        <dd>{pendingCount}건</dd>
      </dl>

      <nav aria-label="자동 수집 바로가기" className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={`/collection?view=items&${query}`}>수집 결과</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`/collection?view=runs&${query}`}>실행 기록</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href={`/collection/instructions?scope=PROGRAM&${query}`}>
            지침
          </Link>
        </Button>
      </nav>
    </>
  );
}

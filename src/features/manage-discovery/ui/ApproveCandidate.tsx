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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  Switch,
  Text,
  Textarea,
} from '@dearby/design-system';
import {
  approveCandidate,
  collectionErrorMessage,
  useRefreshCollection,
  type CollectionCandidate,
} from '@/entities/collection';
import { KIND_GROUPS, kindLabel } from '@/entities/program';
import {
  INTERVAL_MAX,
  INTERVAL_MIN,
  settingsProblems,
  sourceLines,
  SOURCE_URL_MAX,
} from '@/features/edit-collection-settings';
import { ApiError } from '@/shared/api';
import { EditSheet } from '@/shared/ui';

const NAME_MAX = 100;
const WEBSITE_MAX = 500;
const DESCRIPTION_MAX = 200;

const isHttps = (value: string) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * 시리즈로 만들기: 이름 · 종류 · 공식 사이트 · 설명과 수집 설정(켜기 · 주기 · 출처 · 확인 없이 공개 · 바로 수집)을
 * 후보 값으로 채워 보여 주고 고쳐서 만든다. 같은 이름의 시리즈가 있으면 409 PROGRAM_NAME_TAKEN(후보는 그대로).
 * 만들고 나면 그 시리즈의 수집 화면(되풀이)으로 가는 링크를 이 안에 보인다. 목록은 닫을 때 다시 받는다
 * (바로 다시 받으면 확인 대기 목록에서 이 후보가 사라져 이 안내도 함께 사라진다)
 */
export function ApproveCandidate({
  candidate,
}: {
  candidate: CollectionCandidate;
}) {
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState(false);
  const refresh = useRefreshCollection();
  return (
    <EditSheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next && created) {
          setCreated(false);
          void refresh();
        }
      }}
      trigger={
        <Button
          type="button"
          variant="mint"
          aria-label={`${candidate.name} 시리즈로 만들기`}
        >
          시리즈로 만들기
        </Button>
      }
      title="시리즈로 만들기"
    >
      <ApproveForm
        candidate={candidate}
        onCreated={() => setCreated(true)}
        onClose={() => setOpen(false)}
        onConflict={() => void refresh()}
      />
    </EditSheet>
  );
}

function ApproveForm({
  candidate,
  onCreated,
  onClose,
  onConflict,
}: {
  candidate: CollectionCandidate;
  onCreated: () => void;
  onClose: () => void;
  onConflict: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(candidate.name);
  const [kind, setKind] = useState(candidate.kind);
  const [website, setWebsite] = useState(candidate.websiteUrl);
  const [description, setDescription] = useState(candidate.description ?? '');
  const [enabled, setEnabled] = useState(true);
  const [interval, setInterval] = useState('7');
  const [sources, setSources] = useState(candidate.websiteUrl);
  const [autoPublish, setAutoPublish] = useState(false);
  const [collectNow, setCollectNow] = useState(false);
  const [touched, setTouched] = useState(false);

  const settings = settingsProblems({
    enabled,
    interval,
    sources,
    autoPublish,
  });
  const problems = {
    name:
      name.trim() === '' || name.trim().length > NAME_MAX
        ? `이름은 1자부터 ${NAME_MAX}자까지 적어 주세요`
        : null,
    website:
      !isHttps(website.trim()) || website.trim().length > WEBSITE_MAX
        ? `공식 사이트는 https로 시작하는 ${WEBSITE_MAX}자 이하 주소로 적어 주세요`
        : null,
    description:
      description.trim().length > DESCRIPTION_MAX
        ? `설명은 ${DESCRIPTION_MAX}자까지예요`
        : null,
    interval: settings.interval,
    sources:
      settings.sources ??
      (enabled && sourceLines(sources).length === 0
        ? '수집을 켜면 출처가 하나 이상 있어야 해요'
        : null),
  };
  const invalid = Object.values(problems).some((problem) => problem !== null);

  const approve = useMutation({
    mutationFn: () =>
      approveCandidate(candidate.id, {
        name: name.trim(),
        kind,
        websiteUrl: website.trim(),
        description: description.trim(),
        enabled,
        intervalDays: Number(interval),
        sourceUrls: sourceLines(sources),
        autoPublish,
        collectNow: enabled && collectNow,
      }),
    onSuccess: onCreated,
    onError: (error) => {
      // 같은 이름은 이름만 고치면 되고, 확인 대기가 아닌 것은 다른 곳에서 바뀐 것이라 목록을 다시 받는다
      if (
        error instanceof ApiError &&
        error.status === 409 &&
        error.code !== 'PROGRAM_NAME_TAKEN'
      )
        onConflict();
    },
  });

  if (approve.data) {
    const programId = approve.data.programId;
    return (
      <div className="flex flex-col gap-4 pb-1">
        <Text variant="body" role="status">
          시리즈 “{approve.data.programName ?? name}”을(를) 만들었어요
          {enabled
            ? collectNow
              ? '. 수집은 배치가 15초 안에 시작해요'
              : '. 수집은 켜 두었고 정해진 주기에 돌아요'
            : '. 수집은 꺼 두었어요'}
        </Text>
        <div className="flex flex-wrap gap-2">
          {programId && (
            <Button asChild variant="mint">
              <Link href={`/collection/loop?programId=${programId}`}>
                수집 화면으로
              </Link>
            </Button>
          )}
          {programId && (
            <Button asChild variant="outline">
              <Link href={`/programs/${programId}`}>시리즈 상세</Link>
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onClose}>
            닫기
          </Button>
        </div>
      </div>
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!invalid) approve.mutate();
  };
  const shown = (problem: string | null) => (touched ? problem : null);
  const describe = (key: string, help: string, problem: string | null) => (
    <FieldDescription
      id={`${id}-${key}-help`}
      className={shown(problem) ? 'px-4 text-destructive' : 'px-4'}
    >
      {shown(problem) ?? help}
    </FieldDescription>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-1">
      <Text variant="caption" tone="muted">
        {candidate.organizationName ?? '이 조직'}에서 찾은 후보예요. 값을
        확인하고 고친 뒤 만들어 주세요
      </Text>
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>이름</FieldLabel>
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={shown(problems.name) !== null}
          aria-describedby={`${id}-name-help`}
          autoComplete="off"
          className="border border-border"
        />
        {describe(
          'name',
          '회차 · 연도를 뺀 이름이 좋아요(같은 이름의 시리즈가 있으면 만들 수 없어요)',
          problems.name,
        )}
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-kind`}>종류</FieldLabel>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger id={`${id}-kind`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KIND_GROUPS.map((group) => (
              <SelectGroup key={group.label}>
                <SelectLabel>{group.label}</SelectLabel>
                {group.kinds.map((value) => (
                  <SelectItem key={value} value={value}>
                    {kindLabel(value)}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
            {/* 서버가 모르는 종류를 주면 그 값도 고를 수 있게 둔다 */}
            {!KIND_GROUPS.some((group) =>
              group.kinds.some((value) => value === candidate.kind),
            ) && (
              <SelectItem value={candidate.kind}>
                {kindLabel(candidate.kind)}
              </SelectItem>
            )}
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-website`}>공식 사이트</FieldLabel>
        <Input
          id={`${id}-website`}
          type="url"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          aria-invalid={shown(problems.website) !== null}
          aria-describedby={`${id}-website-help`}
          spellCheck={false}
          autoComplete="off"
          className="border border-border"
        />
        {describe('website', 'https로 시작하는 주소예요', problems.website)}
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-description`}>한 줄 설명</FieldLabel>
        <Textarea
          id={`${id}-description`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          aria-invalid={shown(problems.description) !== null}
          aria-describedby={`${id}-description-help`}
          className="border border-border"
        />
        {describe(
          'description',
          `${DESCRIPTION_MAX}자까지 적을 수 있어요`,
          problems.description,
        )}
      </Field>
      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2 text-body">
          <Switch checked={enabled} onCheckedChange={setEnabled} />
          수집 켜기
        </label>
      </div>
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
          value={interval}
          onChange={(e) => setInterval(e.target.value)}
          aria-invalid={shown(problems.interval) !== null}
          aria-describedby={`${id}-interval-help`}
          className="max-w-40 border border-border"
        />
        {describe(
          'interval',
          '마지막 성공한 수집에서 이만큼 지나면 다시 수집해요',
          problems.interval,
        )}
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-sources`}>
          출처 주소(한 줄에 하나, https, {SOURCE_URL_MAX}개까지)
        </FieldLabel>
        <Textarea
          id={`${id}-sources`}
          value={sources}
          onChange={(e) => setSources(e.target.value)}
          rows={3}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={shown(problems.sources) !== null}
          aria-describedby={`${id}-sources-help`}
          className="border border-border"
        />
        {describe(
          'sources',
          '처음에는 공식 사이트가 들어 있어요. 모집 글이 있는 주소를 더해도 좋아요',
          problems.sources,
        )}
      </Field>
      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2 text-body">
          <Switch checked={autoPublish} onCheckedChange={setAutoPublish} />
          확인 없이 공개
        </label>
        <Text variant="caption" tone="muted" className="px-1">
          켜면 새 기수를 운영자가 확인하기 전에 바로 활동으로 만들어요. 끄면
          확인 대기로 남아요
        </Text>
      </div>
      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2 text-body">
          <Switch
            checked={enabled && collectNow}
            disabled={!enabled}
            onCheckedChange={setCollectNow}
          />
          바로 수집하기
        </label>
        <Text variant="caption" tone="muted" className="px-1">
          켜면 만든 뒤 배치가 15초 안에 한 번 수집해요. 끄면 정해진 주기에
          수집해요
        </Text>
      </div>
      {approve.isError && (
        <Text variant="caption" tone="destructive" role="alert">
          {collectionErrorMessage(
            approve.error,
            '만들지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
      <div className="flex flex-wrap-reverse gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={approve.isPending}
          onClick={onClose}
        >
          취소
        </Button>
        <Button
          type="submit"
          variant="mint"
          className="flex-1"
          disabled={approve.isPending}
        >
          {approve.isPending ? '만드는 중' : '시리즈로 만들기'}
        </Button>
      </div>
    </form>
  );
}

'use client';

import { useId, useState, type KeyboardEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Input,
  Segmented,
  Skeleton,
  Switch,
  Text,
  toast,
} from '@dearby/design-system';
import type { DateRange, DateTime } from '@/entities/activity';
import {
  TEAM_APPLY_MODE_LABELS,
  TEAM_APPLY_MODES,
  teamErrorMessage,
  useTeamSettings,
  useUpdateTeamSettings,
  type TeamApplyMode,
  type TeamSettings,
  type TeamSettingsInput,
} from '@/entities/team';
import { ApiError, errorMessage } from '@/shared/api';
import { LoadError, Section } from '@/shared/ui';
import { endsBefore, type DraftDateTime, type DraftRange } from '../lib/draft';
import { RangeFields } from './inputs';

// 팀 인원 한도(서버 TeamSettings.MAX_MEMBERS)
const MEMBERS_MAX = 50;
const INT = /^\d+$/;

type Draft = {
  applyMode: TeamApplyMode;
  minMembers: string;
  maxMembers: string;
  inActivity: boolean;
  formation: DraftRange;
};

const fromDateTime = (value: DateTime | null): DraftDateTime => ({
  date: value?.date ?? '',
  time: value?.time ?? '',
});
const toDateTime = (value: DraftDateTime): DateTime | null =>
  value.date === '' ? null : { date: value.date, time: value.time || null };

const toDraft = (settings: TeamSettings): Draft => ({
  applyMode: settings.applyMode,
  minMembers: settings.minMembers?.toString() ?? '',
  maxMembers: settings.maxMembers?.toString() ?? '',
  inActivity: settings.inActivity,
  formation: {
    from: fromDateTime(settings.formation.from),
    to: fromDateTime(settings.formation.to),
  },
});

const toInput = (draft: Draft): TeamSettingsInput => {
  const count = (text: string) =>
    text.trim() === '' ? null : Number(text.trim());
  return {
    applyMode: draft.applyMode,
    minMembers: count(draft.minMembers),
    maxMembers: count(draft.maxMembers),
    inActivity: draft.inActivity,
    formation: {
      from: toDateTime(draft.formation.from),
      to: toDateTime(draft.formation.to),
    },
  };
};

/** 서버 TeamSettings의 규칙을 저장 전에 먼저 본다(어긋나면 서버가 400) */
function problemsOf(draft: Draft) {
  const problems: string[] = [];
  const min = draft.minMembers.trim();
  const max = draft.maxMembers.trim();
  const needed = draft.applyMode !== 'INDIVIDUAL' || draft.inActivity;
  if ((min === '') !== (max === ''))
    problems.push('팀 인원은 최소와 최대를 함께 넣어 주세요');
  else if (min === '' && needed)
    problems.push(
      '팀을 받거나 활동 안 팀 꾸리기를 켜면 팀 인원의 최소와 최대를 넣어 주세요',
    );
  if (min !== '' && (!INT.test(min) || +min < 1 || +min > MEMBERS_MAX))
    problems.push(`최소 인원은 1에서 ${MEMBERS_MAX} 사이로 넣어 주세요`);
  else if (
    max !== '' &&
    (!INT.test(max) || +max > MEMBERS_MAX || (min !== '' && +max < +min))
  )
    problems.push(
      `최대 인원은 최소 인원 이상 ${MEMBERS_MAX} 이하로 넣어 주세요`,
    );
  if (endsBefore(draft.formation.from, draft.formation.to))
    problems.push('팀 꾸리기 기간의 끝이 시작보다 앞서요');
  return problems;
}

/** "2027년 1월 5일 10:00", 모르면 null */
const momentText = (value: DateTime | null) => {
  if (!value) return null;
  const [y, m, d] = value.date.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일${value.time ? ` ${value.time}` : ''}`;
};
const periodText = (range: DateRange) =>
  `${momentText(range.from) ?? '시작 모름'} ~ ${momentText(range.to) ?? '끝 모름'}`;

/**
 * 팀 절(활동 편집 안, 서버 팀 API "팀 설정", 계약 "## 팀"): 지원 방식, 팀 인원 최소 · 최대, 활동 안 팀 꾸리기와 그 기간.
 * 활동 본문과 따로 된 주소(PUT …/team-settings, 통째로 바꾸기)라 "팀 설정 저장하기"로 따로 저장한다.
 * 활동 저장은 이 칸을 싣지 않고 서버도 그대로 둔다
 */
export function TeamSettingsSection({ activityId }: { activityId: string }) {
  const settings = useTeamSettings(activityId);
  return (
    <Section title="팀">
      {settings.isError ? (
        <LoadError
          message={errorMessage(settings.error, '팀 설정을 불러오지 못했어요')}
          onRetry={() => void settings.refetch()}
        />
      ) : !settings.data ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        // 저장하면 응답으로 초안을 다시 만든다
        <TeamSettingsForm
          key={JSON.stringify(toDraft(settings.data))}
          activityId={activityId}
          settings={settings.data}
          onStale={() => void settings.refetch()}
        />
      )}
    </Section>
  );
}

function TeamSettingsForm({
  activityId,
  settings,
  onStale,
}: {
  activityId: string;
  settings: TeamSettings;
  onStale: () => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(() => toDraft(settings));
  const update = useUpdateTeamSettings(activityId);
  const save = useMutation({
    mutationFn: () => update(toInput(draft)),
    onSuccess: () => toast('팀 설정을 저장했어요'),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 404) onStale();
    },
  });
  const edit = (change: Partial<Draft>) =>
    setDraft((prev) => ({ ...prev, ...change }));
  const problems = problemsOf(draft);
  const changed =
    JSON.stringify(toInput(draft)) !==
    JSON.stringify(toInput(toDraft(settings)));
  const acceptsTeams = draft.applyMode !== 'INDIVIDUAL';
  const submit = () => {
    if (changed && problems.length === 0 && !save.isPending) save.mutate();
  };
  // 숫자 칸의 Enter는 이 절의 저장이다(활동 폼 밖이지만 같은 화면이라 맞춘다)
  const enterSaves = (e: KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    submit();
  };

  return (
    <>
      <Text variant="caption" tone="muted" className="px-1">
        팀으로 지원받을지, 확정된 참가자가 활동 안에서 팀을 꾸릴지 정해요.
        정원은 사람 수로 세요. 활동 저장과 따로 저장해요
      </Text>
      <div className="flex flex-col gap-2">
        <Segmented
          label="지원 방식"
          items={TEAM_APPLY_MODES}
          value={draft.applyMode}
          labels={TEAM_APPLY_MODE_LABELS}
          onChange={(applyMode) => edit({ applyMode })}
        />
        <Text variant="caption" tone="muted" className="px-1">
          {draft.applyMode === 'INDIVIDUAL'
            ? '한 사람씩 지원해요'
            : draft.applyMode === 'TEAM'
              ? '팀장이 팀을 대표해 지원해요. 혼자서는 지원할 수 없어요'
              : '팀으로도, 혼자서도 지원할 수 있어요'}
          {acceptsTeams &&
            '. 지원서 질문은 팀장이 한 번 답하고, 팀장이 고른 트랙이 팀원 모두에게 가요'}
        </Text>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 px-1 text-caption text-muted-foreground">
          팀 인원
        </legend>
        <div className="flex flex-wrap items-center gap-2 px-1">
          <label htmlFor={`${id}-min`} className="text-body">
            최소
          </label>
          <Input
            id={`${id}-min`}
            inputMode="numeric"
            autoComplete="off"
            value={draft.minMembers}
            placeholder="없음"
            onChange={(e) => edit({ minMembers: e.target.value })}
            onKeyDown={enterSaves}
            className="h-10 w-20 rounded-md border border-border bg-background px-3 tabular-nums"
          />
          <span aria-hidden className="text-muted-foreground">
            ~
          </span>
          <label htmlFor={`${id}-max`} className="text-body">
            최대
          </label>
          <Input
            id={`${id}-max`}
            inputMode="numeric"
            autoComplete="off"
            value={draft.maxMembers}
            placeholder="없음"
            onChange={(e) => edit({ maxMembers: e.target.value })}
            onKeyDown={enterSaves}
            className="h-10 w-20 rounded-md border border-border bg-background px-3 tabular-nums"
          />
          <Text variant="caption" tone="muted">
            {`명 (1~${MEMBERS_MAX})`}
          </Text>
        </div>
        <Text variant="caption" tone="muted" className="px-1">
          팀을 받거나 활동 안 팀 꾸리기를 켜면 꼭 넣어요. 호스트가 나눈 팀이
          범위를 벗어나면 막지 않고 알려요
        </Text>
      </fieldset>

      <div className="flex flex-col gap-3">
        <label className="flex items-center gap-3 px-1 text-body">
          <Switch
            checked={draft.inActivity}
            onCheckedChange={(inActivity) => edit({ inActivity })}
          />
          활동 안에서 팀 꾸리기
          {settings.formationOpen && (
            <Badge variant="mint">지금 꾸리는 중</Badge>
          )}
        </label>
        <Text variant="caption" tone="muted" className="px-1">
          켜면 기간 동안 확정된 참가자끼리 초대 · 합류 요청으로 팀을 꾸리고
          옮겨요. 지원 방식이 무엇이든 켤 수 있어요. 호스트가 팀을 나누는 것은
          켜지 않아도 돼요
        </Text>
        {draft.inActivity && (
          <>
            <RangeFields
              label="팀 꾸리기 기간"
              value={draft.formation}
              onChange={(formation) => edit({ formation })}
            />
            <Text variant="caption" tone="muted" className="px-4">
              {`비운 쪽은 활동 기간의 그 끝이에요. 저장된 기간: ${periodText(settings.formationPeriod)}`}
            </Text>
          </>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        {problems.length > 0 && (
          <Text variant="caption" tone="muted">
            {problems.join(' · ')}
          </Text>
        )}
        {save.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {teamErrorMessage(
              save.error,
              '팀 설정을 저장하지 못했어요. 다시 시도해 주세요',
            )}
          </Text>
        )}
        <Button
          type="button"
          className="self-end aria-disabled:opacity-50"
          aria-disabled={!changed || problems.length > 0 || save.isPending}
          onClick={submit}
        >
          팀 설정 저장하기
        </Button>
      </div>
    </>
  );
}

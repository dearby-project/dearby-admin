'use client';

import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Checkbox,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
  toast,
} from '@dearby/design-system';
import type { Participant } from '@/entities/participant';
import {
  assignTeamMember,
  createHostTeam,
  sizeRangeText,
  sizeWarningText,
  TEAM_ORIGIN_LABELS,
  teamErrorMessage,
  useRefreshTeams,
  type Team,
} from '@/entities/team';
import { ApiError } from '@/shared/api';
import { EditSheet, OptionSelect, Section } from '@/shared/ui';

// 팀 이름 한도(서버 Team.NAME_MAX_LENGTH)
const NAME_MAX = 30;

type Person = { userId: string; name: string; handle: string | null };

const personOf = (p: Participant): Person => ({
  userId: p.userId,
  name: p.name ?? p.handle ?? '프로필 없음',
  handle: p.handle,
});

/**
 * 인원 범위 밖 경고(막지 않는다, 계약 "알려 주되 막지는 않습니다"). size는 바뀐 뒤 인원
 */
function sizeProblem(
  name: string,
  size: number,
  min: number | null,
  max: number | null,
) {
  if (max !== null && size > max)
    return `${name}: ${size}명이 돼 최대 ${max}명을 넘어요`;
  if (size === 0) return `${name}: 아무도 남지 않아 팀이 지워져요`;
  if (min !== null && size < min)
    return `${name}: ${size}명이 돼 최소 ${min}명보다 적어요`;
  return null;
}

/**
 * 호스트가 팀 나누기(서버 팀 API "호스트가 팀을 나누기", 계약 같은 절): 활동의 팀 목록과 팀이 없는 확정된 참가자,
 * 새 팀 만들기(팀원 · 팀장), 사람 넣기 · 옮기기. 참가자의 수락 없이 바로 바뀌고 그 사람에게 배정 알림이 간다.
 * 인원 범위를 벗어나도 막지 않고 바꾸기 전에 알리며, 바뀐 뒤에는 서버의 sizeWarning을 보인다
 */
export function TeamsBoard({
  activityId,
  teams,
  participants,
  range,
}: {
  activityId: string;
  teams: Team[];
  participants: Participant[];
  /** 팀 설정의 인원 범위(새 팀에 쓴다) */
  range: { min: number | null; max: number | null };
}) {
  const confirmed = participants.filter((p) => p.approvalStatus === 'APPROVED');
  const teamOf = new Map(
    teams.flatMap((team) => team.members.map((m) => [m.userId, team] as const)),
  );
  const loose = confirmed.filter((p) => !teamOf.has(p.userId));
  const confirmedIds = new Set(confirmed.map((p) => p.userId));
  const rangeText = sizeRangeText(range.min, range.max);

  return (
    <Section
      title="팀 나누기"
      actions={
        <CreateTeam
          activityId={activityId}
          confirmed={confirmed}
          teams={teams}
          teamOf={teamOf}
          range={range}
        />
      }
    >
      <Text variant="caption" tone="muted" className="px-1">
        {`확정된 참가자를 팀에 넣고 옮겨요. 참가자의 수락 없이 바로 바뀌고 그 사람에게 배정 알림이 가요. 팀 인원${
          rangeText ? `(${rangeText})` : ''
        }을 벗어나도 막지 않고 알려요`}
      </Text>
      {teams.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          아직 팀이 없어요
        </Text>
      ) : (
        <ul className="flex flex-col gap-3">
          {teams.map((team) => (
            <TeamCard
              key={team.id}
              activityId={activityId}
              team={team}
              teams={teams}
              confirmedIds={confirmedIds}
            />
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <Text as="h3" variant="body" className="px-1">
          {`팀이 없는 확정된 참가자 ${loose.length}명`}
        </Text>
        {loose.length === 0 ? (
          <Text variant="caption" tone="muted" className="px-1">
            {confirmed.length === 0
              ? '확정된 참가자가 없어요. 확정된 참가자만 팀에 넣을 수 있어요'
              : '모두 팀이 있어요'}
          </Text>
        ) : (
          <ul className="flex flex-col">
            {loose.map((p) => (
              <PersonRow
                key={p.userId}
                activityId={activityId}
                person={personOf(p)}
                from={null}
                teams={teams}
              />
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}

function TeamCard({
  activityId,
  team,
  teams,
  confirmedIds,
}: {
  activityId: string;
  team: Team;
  teams: Team[];
  /** 확정된 참가자. 그 밖(팀으로 지원해 아직 대기 등)은 호스트가 옮길 수 없다(서버 409 NOT_PARTICIPANT) */
  confirmedIds: Set<string>;
}) {
  const id = useId();
  const range = sizeRangeText(team.minMembers, team.maxMembers);
  const warning = sizeWarningText(
    team.sizeWarning,
    team.minMembers,
    team.maxMembers,
  );
  return (
    <li
      aria-labelledby={id}
      className="flex flex-col gap-2 rounded-xl border border-border p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Text as="h3" id={id} variant="body" className="break-words">
          {team.name}
        </Text>
        <Badge variant="outline">{TEAM_ORIGIN_LABELS[team.origin]}</Badge>
        <Text variant="caption" tone="muted" tabular>
          {`${team.members.length}명${range ? ` (${range})` : ''}${
            team.leaderId ? '' : ' · 팀장 없음'
          }`}
        </Text>
        {warning && <Badge variant="destructive">{warning}</Badge>}
      </div>
      {team.members.length > 0 && (
        <ul className="flex flex-col">
          {team.members.map((member) => (
            <PersonRow
              key={member.userId}
              activityId={activityId}
              person={{
                userId: member.userId,
                name: member.name,
                handle: member.handle,
              }}
              leader={member.leader}
              movable={confirmedIds.has(member.userId)}
              from={team}
              teams={teams}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

/** 사람 한 줄: 이름 · 핸들 · 팀장, "옮기기"(팀이 없으면 "팀에 넣기") */
function PersonRow({
  activityId,
  person,
  leader = false,
  movable = true,
  from,
  teams,
}: {
  activityId: string;
  person: Person;
  leader?: boolean;
  movable?: boolean;
  from: Team | null;
  teams: Team[];
}) {
  return (
    <li className="flex flex-wrap items-center gap-2 border-t border-border px-1 py-2 first:border-t-0">
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <span className="break-words">{person.name}</span>
        {person.handle && (
          <Text variant="caption" tone="muted">
            {`@${person.handle}`}
          </Text>
        )}
        {leader && <Badge variant="mint">팀장</Badge>}
      </span>
      {movable ? (
        <MoveSheet
          activityId={activityId}
          person={person}
          leader={leader}
          from={from}
          teams={teams}
        />
      ) : (
        <Text variant="caption" tone="muted">
          확정 전이라 옮길 수 없어요
        </Text>
      )}
    </li>
  );
}

/** 넣기 · 옮기기 시트: 갈 팀을 고르면 두 팀의 바뀐 인원을 견줘 범위 밖이면 알린다(막지 않는다) */
function MoveSheet({
  activityId,
  person,
  leader,
  from,
  teams,
}: {
  activityId: string;
  person: Person;
  leader: boolean;
  from: Team | null;
  teams: Team[];
}) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState('');
  const refresh = useRefreshTeams(activityId);
  const move = useMutation({
    mutationFn: () => assignTeamMember(target, person.userId),
    onSuccess: async (team) => {
      await refresh();
      setOpen(false);
      toast(`${person.name}님을 ${team.name} 팀에 넣었어요`);
    },
    onError: (error) => {
      if (
        error instanceof ApiError &&
        (error.status === 404 || error.code === 'NOT_PARTICIPANT')
      )
        void refresh();
    },
  });
  const others = teams.filter((team) => team.id !== from?.id);
  const to = teams.find((team) => team.id === target);
  const warnings = to
    ? [
        sizeProblem(
          `${to.name} 팀`,
          to.members.length + 1,
          to.minMembers,
          to.maxMembers,
        ),
        from &&
          sizeProblem(
            `${from.name} 팀`,
            from.members.length - 1,
            from.minMembers,
            from.maxMembers,
          ),
        from && leader && from.members.length > 1
          ? `${from.name} 팀: 팀장이 빠져 팀장이 없어져요`
          : null,
      ].filter((w): w is string => Boolean(w))
    : [];
  const verb = from ? '옮기기' : '팀에 넣기';
  return (
    <EditSheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setTarget('');
          move.reset();
        }
      }}
      title={`${person.name} ${verb}`}
      trigger={
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${person.name} ${verb}`}
          disabled={others.length === 0}
        >
          {verb}
        </Button>
      }
    >
      <form
        className="flex flex-col gap-4 pb-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (target && !move.isPending) move.mutate();
        }}
      >
        <Text variant="body" tone="muted">
          {from ? `지금 팀: ${from.name}` : '지금 팀이 없어요'}
        </Text>
        <FieldGroup>
          <Field>
            <FieldLabel>갈 팀</FieldLabel>
            <OptionSelect
              label="갈 팀"
              value={target}
              noneLabel="고르지 않음"
              options={others.map((team) => ({
                value: team.id,
                label: `${team.name} (${team.members.length}명)`,
              }))}
              onChange={setTarget}
            />
          </Field>
        </FieldGroup>
        {warnings.length > 0 && (
          <Text
            variant="caption"
            tone="destructive"
            className="whitespace-pre-line"
          >
            {`${warnings.join('\n')}\n인원 범위를 벗어나도 옮길 수 있어요`}
          </Text>
        )}
        <Text variant="caption" tone="muted">
          {`${person.name}님에게 팀 배정 알림이 가요`}
        </Text>
        {move.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {teamErrorMessage(
              move.error,
              '옮기지 못했어요. 다시 시도해 주세요',
            )}
          </Text>
        )}
        <Button type="submit" size="lg" disabled={!target || move.isPending}>
          {from ? '옮기기' : '넣기'}
        </Button>
      </form>
    </EditSheet>
  );
}

/** 새 팀 만들기 시트: 이름, 팀원(확정된 참가자, 다른 팀에 있으면 옮겨진다), 팀장(팀원 가운데 하나 또는 없음) */
function CreateTeam({
  activityId,
  confirmed,
  teams,
  teamOf,
  range,
}: {
  activityId: string;
  confirmed: Participant[];
  teams: Team[];
  teamOf: Map<string, Team>;
  range: { min: number | null; max: number | null };
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const [leader, setLeader] = useState('');
  const [tried, setTried] = useState(false);
  const refresh = useRefreshTeams(activityId);
  const create = useMutation({
    mutationFn: () =>
      createHostTeam(activityId, {
        name: name.trim(),
        leaderId: leader || null,
        memberIds: members,
      }),
    onSuccess: async (team) => {
      await refresh();
      setOpen(false);
      toast(`${team.name} 팀을 만들었어요`);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'NOT_PARTICIPANT')
        void refresh();
    },
  });
  const nameProblem =
    name.trim() === ''
      ? '팀 이름을 넣어 주세요'
      : name.trim().length > NAME_MAX
        ? `팀 이름은 ${NAME_MAX}자까지예요`
        : null;
  const people = confirmed.map(personOf);
  const chosen = people.filter((p) => members.includes(p.userId));

  // 바꾼 뒤 인원: 새 팀과, 사람이 빠지는 팀들
  const leaving = new Map<string, number>();
  for (const userId of members) {
    const team = teamOf.get(userId);
    if (team) leaving.set(team.id, (leaving.get(team.id) ?? 0) + 1);
  }
  const warnings = [
    members.length > 0
      ? sizeProblem('새 팀', members.length, range.min, range.max)
      : null,
    ...teams.flatMap((team) => {
      const n = leaving.get(team.id);
      if (!n) return [];
      const lost =
        team.leaderId &&
        members.includes(team.leaderId) &&
        team.members.length > n
          ? `${team.name} 팀: 팀장이 빠져 팀장이 없어져요`
          : null;
      return [
        sizeProblem(
          `${team.name} 팀`,
          team.members.length - n,
          team.minMembers,
          team.maxMembers,
        ),
        lost,
      ];
    }),
  ].filter((w): w is string => Boolean(w));

  return (
    <EditSheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setName('');
          setMembers([]);
          setLeader('');
          setTried(false);
          create.reset();
        }
      }}
      title="새 팀 만들기"
      trigger={
        <Button type="button" variant="outline" size="sm" icon="add">
          새 팀
        </Button>
      }
    >
      <form
        className="flex flex-col gap-4 pb-1"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!nameProblem && !create.isPending) create.mutate();
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>팀 이름</FieldLabel>
            <Input
              id={`${id}-name`}
              value={name}
              autoComplete="off"
              placeholder="예: 1조"
              aria-invalid={tried && nameProblem ? true : undefined}
              aria-describedby={
                tried && nameProblem ? `${id}-name-problem` : undefined
              }
              onChange={(e) => setName(e.target.value)}
            />
            {tried && nameProblem && (
              <Text
                id={`${id}-name-problem`}
                variant="caption"
                tone="destructive"
              >
                {nameProblem}
              </Text>
            )}
          </Field>
        </FieldGroup>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 text-caption text-muted-foreground">
            {`팀원(확정된 참가자, ${members.length}명 고름)`}
          </legend>
          {people.length === 0 ? (
            <Text variant="caption" tone="muted">
              확정된 참가자가 없어요. 빈 팀으로 만들고 나중에 넣을 수 있어요
            </Text>
          ) : (
            <ul className="flex max-h-64 flex-col overflow-y-auto rounded-md border border-border">
              {people.map((person) => {
                const current = teamOf.get(person.userId);
                const checked = members.includes(person.userId);
                return (
                  <li
                    key={person.userId}
                    className="border-t border-border first:border-t-0"
                  >
                    <label className="flex items-center gap-3 px-3 py-2 text-body">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(on) => {
                          setMembers((prev) =>
                            on === true
                              ? [...prev, person.userId]
                              : prev.filter((u) => u !== person.userId),
                          );
                          if (on !== true && leader === person.userId)
                            setLeader('');
                        }}
                      />
                      <span className="min-w-0 flex-1 break-words">
                        {person.name}
                      </span>
                      <Text variant="caption" tone="muted">
                        {current ? `${current.name} 팀에서 옮겨요` : '팀 없음'}
                      </Text>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </fieldset>
        <FieldGroup>
          <Field>
            <FieldLabel>팀장</FieldLabel>
            <OptionSelect
              label="팀장"
              value={leader}
              noneLabel="팀장 없음(팀원 추가 · 내보내기는 호스트만)"
              options={chosen.map((p) => ({ value: p.userId, label: p.name }))}
              onChange={setLeader}
            />
          </Field>
        </FieldGroup>
        {warnings.length > 0 && (
          <Text
            variant="caption"
            tone="destructive"
            className="whitespace-pre-line"
          >
            {`${warnings.join('\n')}\n인원 범위를 벗어나도 만들 수 있어요`}
          </Text>
        )}
        <Text variant="caption" tone="muted">
          고른 사람에게 팀 배정 알림이 가요
        </Text>
        {create.isError && (
          <Text variant="caption" tone="destructive" role="alert">
            {teamErrorMessage(
              create.error,
              '팀을 만들지 못했어요. 다시 시도해 주세요',
            )}
          </Text>
        )}
        <Button type="submit" size="lg" disabled={create.isPending}>
          만들기
        </Button>
      </form>
    </EditSheet>
  );
}

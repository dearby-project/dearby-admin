import { useId, useState } from 'react';
import {
  Button,
  FieldGroup,
  Icon,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Text,
} from '@dearby/design-system';
import {
  activityErrorMessage,
  GROUP_LABEL_LABELS,
  TRACK_GROUP_MODE_LABELS,
  TRACK_ICON_LABELS,
  type TrackGroupLabel,
  type TrackGroupMode,
  type TrackIcon,
} from '@/entities/activity';
import {
  FIELD_LABELS,
  move,
  neighborKey,
  OVERRIDE_FIELDS,
  type DraftGroup,
  type DraftTrack,
  type OverrideField,
} from '../lib/draft';
import type { ActivityForm } from '../model/useActivityForm';
import {
  canHide,
  canLimit,
  capacityProblem,
  type TrackSettings,
} from '../model/useTrackSettings';
import {
  focusRow,
  focusSoon,
  LinesField,
  PlaceFields,
  RangeFields,
  RowActions,
  Section,
  SectionError,
  TextField,
} from './inputs';

const LABELS = Object.keys(GROUP_LABEL_LABELS) as TrackGroupLabel[];
const ICONS = Object.keys(TRACK_ICON_LABELS) as TrackIcon[];
const MODES = Object.keys(TRACK_GROUP_MODE_LABELS) as TrackGroupMode[];
/** 방식마다의 뜻(서버 "구분의 방식") */
const MODE_HINTS: Record<TrackGroupMode, string> = {
  PICK: '참가자는 속하지 않고 시간표에서 골라 담아요. 일정을 넣을 수 없어요',
  APPLY: '지원자가 지원할 때 골라요. 선발 과정 · 활동 일정 모두 넣을 수 있어요',
  ASSIGN: '호스트가 참가자를 배정해요. 활동 일정만 넣을 수 있어요',
};
const NO_ICON = '__none__';
const GROUP_MAX = 5;
const TRACK_MAX = 20;

/**
 * 구분 편집(시안 ③-f~h "어드민은 기본값 폼 그대로 두고 구분 절 항목마다 이 항목만 다르게"):
 * 묶음(종류 · 이름 · 아이콘)마다 항목을 두고, 항목마다 "이 항목만 다르게"를 펼쳐 칸을 골라 덮어쓴다.
 * 항목의 일정은 위 일정 편집기의 보기 전환에서 고친다. 묶음 순서가 해석 순서다(같은 칸은 뒤 묶음이 이긴다).
 * 묶음마다 참가자의 항목을 정하는 방식(골라 담기 · 지원할 때 고름 · 호스트가 배정)을 고른다
 */
export function TrackGroupsEditor({
  form,
  settings,
  error,
}: {
  form: ActivityForm;
  /** 트랙 정원 · 가리기(고치기에서만). 만들기에는 없다 */
  settings: TrackSettings | null;
  error: string | null;
}) {
  const { draft, edit } = form;
  const addId = useId();
  return (
    <Section
      title="구분"
      actions={
        <Button
          id={addId}
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          aria-disabled={draft.groups.length >= GROUP_MAX}
          className="aria-disabled:opacity-50"
          onClick={() =>
            draft.groups.length < GROUP_MAX &&
            focusRow(form.groups.add(), addId)
          }
        >
          묶음
        </Button>
      }
    >
      {draft.groups.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          구분이 없어요. 캠퍼스 · 트랙처럼 지원자가 고르는 갈래가 있으면 묶음을
          더해요
        </Text>
      ) : (
        <ol className="flex flex-col gap-4">
          {draft.groups.map((group, index) => (
            <li key={group.key} data-row={group.key}>
              <GroupCard
                group={group}
                index={index}
                form={form}
                settings={settings}
                last={index === draft.groups.length - 1}
                onChange={(mutate) => edit((d) => mutate(d.groups[index]))}
                onMove={(dir) => edit((d) => move(d.groups, index, dir))}
                onRemove={() => {
                  focusRow(neighborKey(draft.groups, index), addId);
                  edit((d) => void d.groups.splice(index, 1));
                }}
              />
            </li>
          ))}
        </ol>
      )}
      <SectionError message={error} />
      {settings?.any && <TrackSettingsBar settings={settings} />}
    </Section>
  );
}

/**
 * 트랙 설정 저장 줄: 가리기 · 정원은 활동 본문과 따로 된 주소(track-settings)라 활동의 "저장하기"와 따로 저장한다.
 * 활동 폼 안이라 type="button"이다(Enter로 활동이 저장되지 않게 정원 칸은 Enter를 이 저장으로 돌린다)
 */
function TrackSettingsBar({ settings }: { settings: TrackSettings }) {
  const { save } = settings;
  const blocked = !settings.dirty || settings.problem !== null;
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="caption" tone="muted" className="flex-1 px-1">
          {settings.dirty
            ? '저장하지 않은 트랙 정원 · 가리기가 있어요. 활동 저장과 따로 저장해요'
            : '트랙 정원 · 다른 트랙의 일정 가리기는 활동 저장과 따로 저장해요'}
        </Text>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-disabled={blocked || save.isPending}
          className="aria-disabled:opacity-50"
          onClick={settings.submit}
        >
          트랙 설정 저장하기
        </Button>
      </div>
      {settings.problem && (
        <Text variant="caption" tone="destructive" className="px-1">
          {settings.problem}
        </Text>
      )}
      {save.isError && (
        <Text
          variant="caption"
          tone="destructive"
          role="alert"
          className="px-1"
        >
          {activityErrorMessage(
            save.error,
            '트랙 설정을 저장하지 못했어요. 다시 시도해 주세요',
          )}
        </Text>
      )}
    </div>
  );
}

/** 묶음의 트랙 설정 칸: 다른 트랙의 일정 가리기(참가자가 트랙에 속하는 구분만). 저장된 묶음 · 방식에서만 고친다 */
function GroupSettings({
  group,
  name,
  settings,
}: {
  group: DraftGroup;
  name: string;
  settings: TrackSettings;
}) {
  const saved = settings.savedGroup(group.id);
  const savedMode = saved?.mode ?? 'APPLY';
  // 활동을 저장하면 방식에 맞지 않는 설정은 서버가 뗀다(골라 담기는 가리기, 지원할 때 고름이 아니면 정원)
  const dropped = saved
    ? [
        !canHide(group.mode) && saved.hideOtherTracks ? '가리기' : null,
        !canLimit(group.mode) &&
        canLimit(savedMode) &&
        saved.tracks.some((t) => t.capacity != null)
          ? '트랙 정원'
          : null,
      ].filter(Boolean)
    : [];
  return (
    <>
      {dropped.length > 0 && (
        <Text variant="caption" tone="amber" className="px-1">
          {`방식을 바꿔 활동을 저장하면 이 묶음의 ${dropped.join(' · ')} 설정이 지워져요`}
        </Text>
      )}
      {canHide(group.mode) &&
        (!saved ? (
          <Text variant="caption" tone="muted" className="px-1">
            {canLimit(group.mode)
              ? '다른 트랙의 일정 가리기 · 트랙 정원은 활동을 저장한 뒤 정할 수 있어요'
              : '다른 트랙의 일정 가리기는 활동을 저장한 뒤 정할 수 있어요'}
          </Text>
        ) : !canHide(savedMode) ? (
          <Text variant="caption" tone="muted" className="px-1">
            {canLimit(group.mode)
              ? '방식을 바꿨어요. 활동을 저장한 뒤 가리기 · 트랙 정원을 정할 수 있어요'
              : '방식을 바꿨어요. 활동을 저장한 뒤 가리기를 정할 수 있어요'}
          </Text>
        ) : (
          <HideSwitch
            groupId={saved.id}
            name={name}
            settings={settings}
            note={
              canLimit(group.mode) && !canLimit(savedMode)
                ? '방식을 바꿨어요. 트랙 정원은 활동을 저장한 뒤 정할 수 있어요'
                : null
            }
          />
        ))}
    </>
  );
}

/** 다른 트랙의 일정 가리기 스위치(저장된 방식과 지금 방식 모두 가릴 수 있을 때) */
function HideSwitch({
  groupId,
  name,
  settings,
  note,
}: {
  groupId: string;
  name: string;
  settings: TrackSettings;
  note: string | null;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center gap-2 px-1 text-body">
        <Switch
          checked={settings.hideOf(groupId)}
          onCheckedChange={(on) => settings.setHide(groupId, on)}
          aria-label={`${name} 다른 트랙의 일정 가리기`}
        />
        다른 트랙의 일정 가리기
      </label>
      <Text variant="caption" tone="muted" className="px-1">
        켜면 확정된 참가자에게 공통 일정과 자기 트랙의 일정만 보여요. 아직
        배정받지 않은 참가자에게는 공통 일정만 보여요. 방문자 · 지원자 ·
        호스트는 모두 봐요
      </Text>
      {note && (
        <Text variant="caption" tone="muted" className="px-1">
          {note}
        </Text>
      )}
    </div>
  );
}

function GroupCard({
  group,
  index,
  form,
  settings,
  last,
  onChange,
  onMove,
  onRemove,
}: {
  group: DraftGroup;
  index: number;
  form: ActivityForm;
  settings: TrackSettings | null;
  last: boolean;
  onChange: (mutate: (group: DraftGroup) => void) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const id = useId();
  // 정원 칸은 저장된 "지원할 때 고름" 묶음이고 방식을 바꾸지 않았을 때만
  const saved = settings?.savedGroup(group.id);
  const limits =
    settings && saved && canLimit(group.mode) && saved.mode === group.mode
      ? settings
      : null;
  // 이름이 같거나 비어도 화면 읽기에서 갈리게 순번을 붙인다
  const name = `${index + 1}번 묶음 ${group.name.trim()}`.trim();
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label={`${index + 1}번 묶음 이름`}
          value={group.name}
          placeholder="이름 (캠퍼스, 트랙)"
          maxLength={20}
          autoComplete="off"
          onChange={(e) =>
            onChange((g) => {
              g.name = e.target.value;
            })
          }
          className="h-11 min-w-40 flex-1 rounded-md border border-border px-3"
        />
        <Select
          value={group.label}
          onValueChange={(value) =>
            onChange((g) => {
              g.label = value as TrackGroupLabel;
            })
          }
        >
          <SelectTrigger aria-label={`${name} 종류`} className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LABELS.map((label) => (
              <SelectItem key={label} value={label}>
                {GROUP_LABEL_LABELS[label]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={group.icon ?? NO_ICON}
          onValueChange={(value) =>
            onChange((g) => {
              g.icon = value === NO_ICON ? null : (value as TrackIcon);
            })
          }
        >
          <SelectTrigger aria-label={`${name} 아이콘`} className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_ICON}>아이콘 없음 (갈림길)</SelectItem>
            {ICONS.map((icon) => (
              <SelectItem key={icon} value={icon}>
                {TRACK_ICON_LABELS[icon]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={group.mode}
          onValueChange={(value) =>
            onChange((g) => {
              g.mode = value as TrackGroupMode;
            })
          }
        >
          <SelectTrigger aria-label={`${name} 방식`} className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODES.map((mode) => (
              <SelectItem key={mode} value={mode}>
                {TRACK_GROUP_MODE_LABELS[mode]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <RowActions
          name={name}
          first={index === 0}
          last={last}
          onUp={() => onMove(-1)}
          onDown={() => onMove(1)}
          onRemove={onRemove}
        />
      </div>
      <Text variant="caption" tone="muted" className="px-1">
        {MODE_HINTS[group.mode]}
      </Text>
      {settings && (
        <GroupSettings group={group} name={name} settings={settings} />
      )}
      <ol aria-label={`${name}의 항목`} className="flex flex-col gap-2">
        {group.tracks.map((track, i) => (
          <li key={track.key} data-row={track.key}>
            <TrackRow
              track={track}
              name={`${name}의 ${i + 1}번 항목`}
              form={form}
              limits={limits}
              first={i === 0}
              last={i === group.tracks.length - 1}
              only={group.tracks.length === 1}
              onChange={(mutate) => onChange((g) => mutate(g.tracks[i]))}
              onMove={(d) => onChange((g) => move(g.tracks, i, d))}
              onRemove={() => {
                focusRow(neighborKey(group.tracks, i), `${id}-add`);
                onChange((g) => void g.tracks.splice(i, 1));
              }}
            />
          </li>
        ))}
      </ol>
      <Button
        id={`${id}-add`}
        type="button"
        variant="outline"
        size="sm"
        icon="add"
        aria-label={`${name}에 항목 더하기`}
        aria-disabled={group.tracks.length >= TRACK_MAX}
        className="self-start aria-disabled:opacity-50"
        onClick={() =>
          group.tracks.length < TRACK_MAX &&
          focusRow(form.groups.addTrack(group.key), `${id}-add`)
        }
      >
        항목
      </Button>
    </div>
  );
}

/** 항목 한 줄: 이름과 "이 항목만 다르게"(펼치면 칸마다 켜고 값을 넣는다) */
function TrackRow({
  track,
  name: label,
  form,
  limits,
  first,
  last,
  only,
  onChange,
  onMove,
  onRemove,
}: {
  track: DraftTrack;
  /** 화면 읽기의 줄 이름("1번 묶음 캠퍼스의 2번 항목") */
  name: string;
  form: ActivityForm;
  /** 트랙 정원을 둘 수 있는 묶음이면 트랙 설정(저장된 지원할 때 고름 묶음) */
  limits: TrackSettings | null;
  first: boolean;
  last: boolean;
  /** 묶음의 마지막 항목은 뺄 수 없다(묶음마다 항목 1개 이상) */
  only: boolean;
  onChange: (mutate: (track: DraftTrack) => void) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const name = `${label} ${track.name.trim()}`.trim();
  const overridden = OVERRIDE_FIELDS.filter(
    (field) => track.overrides.on[field],
  );
  const summary = [
    ...overridden.map((field) => FIELD_LABELS[field]),
    ...(track.schedules.length > 0 ? [`일정 ${track.schedules.length}개`] : []),
  ];

  return (
    <div className="flex flex-col gap-3 rounded-md border border-border px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label={`${label} 이름`}
          value={track.name}
          placeholder="이름 (서울, 피지컬 AI)"
          maxLength={30}
          autoComplete="off"
          onChange={(e) =>
            onChange((t) => {
              t.name = e.target.value;
            })
          }
          className="h-10 min-w-40 flex-1 rounded-md bg-background px-3"
        />
        {limits && <CapacityInput track={track} name={name} limits={limits} />}
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`${name}만 다르게`}
          aria-expanded={open}
          aria-controls={open ? `${id}-overrides` : undefined}
          onClick={() => setOpen(!open)}
        >
          이 항목만 다르게
          <Icon name={open ? 'chevronDown' : 'chevronRight'} size={16} />
        </Button>
        <RowActions
          name={name}
          first={first}
          last={last}
          onUp={() => onMove(-1)}
          onDown={() => onMove(1)}
          onRemove={onRemove}
          removable={!only}
        />
      </div>
      {!open && summary.length > 0 && (
        <Text variant="caption" tone="muted" className="px-1">
          다르게: {summary.join(' · ')}
        </Text>
      )}
      {open && (
        <div id={`${id}-overrides`} className="flex flex-col gap-3 pb-1">
          {OVERRIDE_FIELDS.map((field) => (
            <div key={field} className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-body">
                <Switch
                  checked={track.overrides.on[field]}
                  onCheckedChange={(checked) =>
                    form.groups.toggleOverride(track.key, field, checked)
                  }
                  aria-label={`${name} ${FIELD_LABELS[field]} 다르게`}
                />
                {FIELD_LABELS[field]}
              </label>
              {track.overrides.on[field] && (
                <OverrideInput
                  track={track}
                  name={name}
                  field={field}
                  onChange={onChange}
                />
              )}
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <Text variant="body" className="flex-1">
              일정 {track.schedules.length}개
            </Text>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={`${name}의 일정 고치기`}
              onClick={() => {
                form.setView({ kind: 'track', key: track.key });
                // 일정 편집기는 이 절보다 위라 눌러도 바뀐 것이 안 보이므로 고른 보기로 초점을 옮긴다
                focusSoon('[aria-label="일정 보기"] [aria-checked="true"]');
              }}
            >
              이 항목의 일정 고치기
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** 트랙 정원 칸(비우면 정원 없음). 저장하지 않은 항목은 id가 없어 활동을 저장한 뒤 넣는다 */
function CapacityInput({
  track,
  name,
  limits,
}: {
  track: DraftTrack;
  name: string;
  limits: TrackSettings;
}) {
  const id = useId();
  const saved = limits.savedTrack(track.id);
  if (!saved?.id)
    return (
      <Text variant="caption" tone="muted" className="w-28">
        정원: 저장 뒤
      </Text>
    );
  const trackId = saved.id;
  const value = limits.capacityOf(trackId);
  const problem = capacityProblem(value);
  return (
    <div className="flex items-center gap-1.5">
      <label htmlFor={id} className="text-caption text-muted-foreground">
        <span className="sr-only">{`${name} `}</span>정원
      </label>
      <Input
        id={id}
        inputMode="numeric"
        value={value}
        placeholder="제한 없음"
        autoComplete="off"
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? `${id}-problem` : undefined}
        onChange={(e) => limits.setCapacity(trackId, e.target.value)}
        // 활동 폼 안이라 Enter가 활동을 저장하지 않게 트랙 설정 저장으로 돌린다
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          limits.submit();
        }}
        className="h-10 w-24 rounded-md border border-border bg-background px-3 tabular-nums aria-invalid:border-destructive"
      />
      {problem && (
        <span id={`${id}-problem`} className="sr-only">
          {problem}
        </span>
      )}
    </div>
  );
}

function OverrideInput({
  track,
  name,
  field,
  onChange,
}: {
  track: DraftTrack;
  /** 칸 이름 앞에 화면 읽기로만 붙는 항목 이름 */
  name: string;
  field: OverrideField;
  onChange: (mutate: (track: DraftTrack) => void) => void;
}) {
  const o = track.overrides;
  if (field === 'place')
    return (
      <PlaceFields
        labelPrefix={name}
        value={o.place}
        onChange={(place) =>
          onChange((t) => {
            t.overrides.place = place;
          })
        }
      />
    );
  if (field === 'period')
    return (
      <RangeFields
        label={FIELD_LABELS.period}
        labelPrefix={name}
        value={o.period}
        onChange={(period) =>
          onChange((t) => {
            t.overrides.period = period;
          })
        }
      />
    );
  if (field === 'fee')
    return (
      <FieldGroup>
        <TextField
          label={FIELD_LABELS.fee}
          labelPrefix={name}
          value={o.fee}
          onChange={(fee) =>
            onChange((t) => {
              t.overrides.fee = fee;
            })
          }
        />
      </FieldGroup>
    );
  return (
    <FieldGroup>
      <LinesField
        label={FIELD_LABELS[field]}
        labelPrefix={name}
        value={o[field]}
        onChange={(value) =>
          onChange((t) => {
            t.overrides[field] = value;
          })
        }
        placeholder="한 줄에 하나"
      />
    </FieldGroup>
  );
}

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
  error,
}: {
  form: ActivityForm;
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
    </Section>
  );
}

function GroupCard({
  group,
  index,
  form,
  last,
  onChange,
  onMove,
  onRemove,
}: {
  group: DraftGroup;
  index: number;
  form: ActivityForm;
  last: boolean;
  onChange: (mutate: (group: DraftGroup) => void) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const id = useId();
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
      <ol aria-label={`${name}의 항목`} className="flex flex-col gap-2">
        {group.tracks.map((track, i) => (
          <li key={track.key} data-row={track.key}>
            <TrackRow
              track={track}
              name={`${name}의 ${i + 1}번 항목`}
              form={form}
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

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
  TRACK_ICON_LABELS,
  type TrackGroupLabel,
  type TrackIcon,
} from '@/entities/activity';
import {
  FIELD_LABELS,
  move,
  OVERRIDE_FIELDS,
  type Draft,
  type DraftGroup,
  type DraftTrack,
  type OverrideField,
} from '../lib/draft';
import type { ActivityForm } from '../model/useActivityForm';
import {
  LinesField,
  PlaceFields,
  RangeFields,
  RowActions,
  Section,
  TextField,
} from './inputs';

const LABELS = Object.keys(GROUP_LABEL_LABELS) as TrackGroupLabel[];
const ICONS = Object.keys(TRACK_ICON_LABELS) as TrackIcon[];
const NO_ICON = '__none__';
const GROUP_MAX = 5;
const TRACK_MAX = 20;

/**
 * 구분 편집(시안 ③-f~h "어드민은 기본값 폼 그대로 두고 구분 절 항목마다 이 항목만 다르게"):
 * 묶음(종류 · 이름 · 아이콘)마다 항목을 두고, 항목마다 "이 항목만 다르게"를 펼쳐 칸을 골라 덮어쓴다.
 * 항목의 일정은 위 일정 편집기의 보기 전환에서 고친다. 묶음 순서가 해석 순서다(같은 칸은 뒤 묶음이 이긴다)
 */
export function TrackGroupsEditor({ form }: { form: ActivityForm }) {
  const { draft, edit } = form;
  return (
    <Section
      title="구분"
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          aria-disabled={draft.groups.length >= GROUP_MAX}
          className="aria-disabled:opacity-50"
          onClick={() => draft.groups.length < GROUP_MAX && form.groups.add()}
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
            <li key={group.key}>
              <GroupCard
                group={group}
                draft={draft}
                first={index === 0}
                last={index === draft.groups.length - 1}
                onChange={(mutate) => edit((d) => mutate(d.groups[index]))}
                onMove={(dir) => edit((d) => move(d.groups, index, dir))}
                onRemove={() => edit((d) => void d.groups.splice(index, 1))}
                onAddTrack={() => form.groups.addTrack(group.key)}
                onShowSchedules={(key) => form.setView({ kind: 'track', key })}
              />
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

function GroupCard({
  group,
  draft,
  first,
  last,
  onChange,
  onMove,
  onRemove,
  onAddTrack,
  onShowSchedules,
}: {
  group: DraftGroup;
  draft: Draft;
  first: boolean;
  last: boolean;
  onChange: (mutate: (group: DraftGroup) => void) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
  onAddTrack: () => void;
  onShowSchedules: (trackKey: string) => void;
}) {
  const id = useId();
  const name = `${group.name.trim() || '이름 없는'} 묶음`;
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="묶음 이름"
          value={group.name}
          placeholder="이름 (캠퍼스, 트랙)"
          maxLength={20}
          autoComplete="off"
          onChange={(e) =>
            onChange((g) => {
              g.name = e.target.value;
            })
          }
          className="h-11 min-w-40 flex-1 rounded-md bg-muted px-3"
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
        <RowActions
          name={name}
          first={first}
          last={last}
          onUp={() => onMove(-1)}
          onDown={() => onMove(1)}
          onRemove={onRemove}
        />
      </div>
      <ol aria-label={`${name}의 항목`} className="flex flex-col gap-2">
        {group.tracks.map((track, index) => (
          <li key={track.key}>
            <TrackRow
              track={track}
              draft={draft}
              first={index === 0}
              last={index === group.tracks.length - 1}
              only={group.tracks.length === 1}
              onChange={(mutate) => onChange((g) => mutate(g.tracks[index]))}
              onMove={(d) => onChange((g) => move(g.tracks, index, d))}
              onRemove={() => onChange((g) => void g.tracks.splice(index, 1))}
              onShowSchedules={() => onShowSchedules(track.key)}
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
        onClick={() => group.tracks.length < TRACK_MAX && onAddTrack()}
      >
        항목
      </Button>
    </div>
  );
}

/** 항목 한 줄: 이름과 "이 항목만 다르게"(펼치면 칸마다 켜고 값을 넣는다) */
function TrackRow({
  track,
  draft,
  first,
  last,
  only,
  onChange,
  onMove,
  onRemove,
  onShowSchedules,
}: {
  track: DraftTrack;
  draft: Draft;
  first: boolean;
  last: boolean;
  /** 묶음의 마지막 항목은 뺄 수 없다(묶음마다 항목 1개 이상) */
  only: boolean;
  onChange: (mutate: (track: DraftTrack) => void) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
  onShowSchedules: () => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const name = track.name.trim() || '이름 없는 항목';
  const overridden = OVERRIDE_FIELDS.filter(
    (field) => track.overrides.on[field],
  );
  const summary = [
    ...overridden.map((field) => FIELD_LABELS[field]),
    ...(track.schedules.length > 0 ? [`일정 ${track.schedules.length}개`] : []),
  ];

  /** 칸을 켜면 기본값을 채워 둔다(고칠 곳만 바꾸게) */
  const toggle = (field: OverrideField, on: boolean) =>
    onChange((t) => {
      t.overrides.on[field] = on;
      if (!on) return;
      const o = t.overrides;
      if (field === 'place' && Object.values(o.place).every((v) => v === ''))
        o.place = { ...draft.place };
      else if (field === 'period' && !o.period.from.date && !o.period.to.date)
        o.period = structuredClone(draft.period);
      else if (field !== 'place' && field !== 'period' && o[field] === '')
        o[field] = draft[field];
    });

  return (
    <div className="flex flex-col gap-3 rounded-md bg-muted px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="항목 이름"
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
          aria-expanded={open}
          aria-controls={`${id}-overrides`}
          onClick={() => setOpen(!open)}
        >
          이 항목만 다르게
          <Icon name={open ? 'chevronDown' : 'chevronRight'} size={16} />
        </Button>
        <RowActions
            name={`${name} 항목`}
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
                  onCheckedChange={(checked) => toggle(field, checked)}
                />
                {FIELD_LABELS[field]}
              </label>
              {track.overrides.on[field] && (
                <OverrideInput
                  track={track}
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
              onClick={onShowSchedules}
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
  field,
  onChange,
}: {
  track: DraftTrack;
  field: OverrideField;
  onChange: (mutate: (track: DraftTrack) => void) => void;
}) {
  const o = track.overrides;
  if (field === 'place')
    return (
      <PlaceFields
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


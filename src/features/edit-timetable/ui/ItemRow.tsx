import { useId, useState } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  FieldGroup,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Text,
} from '@dearby/design-system';
import { TRACK_GROUP_MODE_LABELS } from '@/entities/activity';
import { PLACE_ADDRESS_HINT, PlacePicker } from '@/entities/place';
import type { TimetableItemKind } from '@/entities/timetable';
import { RowActions } from '@/shared/ui';
import {
  emptyPart,
  isPickable,
  LIMITS,
  parseTags,
  type DraftItem,
  type DraftPart,
  type TimetableSectionInfo,
} from '../lib/draft';
import type { TimetableForm } from '../model/useTimetableForm';
import { DayTimeInputs, LineField, LongField, SpeakersField } from './fields';

const coordOf = (value: string) =>
  value.trim() === '' || Number.isNaN(Number(value)) ? null : Number(value);

const KINDS = ['ITEM', 'BREAK'] as const satisfies TimetableItemKind[];
const KIND_LABELS: Record<TimetableItemKind, string> = {
  ITEM: '항목',
  BREAK: '쉬는 시간',
};

/** 섹션 고르기에 보일 이름("면접", "서울 · AI · 정규 세션") */
export const sectionName = (section: TimetableSectionInfo) =>
  section.owner ? `${section.owner} · ${section.title}` : section.title;

/** 접은 줄에 보일, 채운 자세한 칸 요약 */
function detailSummary(item: DraftItem) {
  const tags = parseTags(item.tags).length;
  return [
    item.description.trim() && '소개',
    (item.place.name.trim() || item.place.address.trim()) && '장소',
    item.online && '온라인',
    tags > 0 && `태그 ${tags}`,
    item.label.trim() && `표시 이름 ${item.label.trim()}`,
    item.audience.trim() && '추천 대상',
    item.speakers.length > 0 && `발표자 ${item.speakers.length}`,
    item.parts.length > 0 && `파트 ${item.parts.length}`,
    item.sourceUrl.trim() && '원문 링크',
  ].filter(Boolean);
}

/**
 * 시간표 항목 한 줄: 종류 · 제목 · 시작 · 끝 · 줄 버튼(위로 · 아래로 · 복제 · 빼기), 대상 트랙, 자세히(펼침).
 * 저장 전 문제와 서버 400(이 항목을 가리킨 것)은 줄 아래에 보인다
 */
export function ItemRow({
  form,
  item,
  section,
  index,
  first,
  last,
  onDuplicate,
  onRemove,
}: {
  form: TimetableForm;
  item: DraftItem;
  section: TimetableSectionInfo;
  /** 섹션 안 순번(0부터) */
  index: number;
  first: boolean;
  last: boolean;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const detailsId = useId();
  const [open, setOpen] = useState(false);
  const update = (mutate: (item: DraftItem) => void) =>
    form.items.update(item.key, mutate);
  const name = `${index + 1}번 항목 ${item.title.trim()}`.trim();
  const plain = item.kind === 'ITEM';
  const issues = form.issuesOf(item.key);
  const serverError =
    form.errorItemKey === item.key && form.save.error instanceof Error
      ? form.save.error.message
      : null;
  const summary = detailSummary(item);
  const pickable = isPickable(item, form.tracks);
  return (
    <div
      className="flex flex-col gap-3 rounded-lg border border-border p-3 aria-invalid:border-destructive"
      aria-invalid={issues.length > 0 || serverError !== null}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={item.kind}
          onValueChange={(kind) =>
            update((i) => {
              i.kind = kind as TimetableItemKind;
            })
          }
        >
          <SelectTrigger aria-label={`${name} 종류`} className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KINDS.map((kind) => (
              <SelectItem key={kind} value={kind}>
                {KIND_LABELS[kind]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          aria-label={`${index + 1}번 항목 제목`}
          value={item.title}
          placeholder={
            plain ? '제목 (기조연설, 트랙 발표)' : '제목 (점심, 휴식)'
          }
          maxLength={LIMITS.title}
          autoComplete="off"
          onChange={(e) =>
            update((i) => {
              i.title = e.target.value;
            })
          }
          className="h-11 min-w-48 flex-1 rounded-md border border-border px-3"
        />
        {pickable && <Badge variant="mint">골라 담기</Badge>}
        <RowActions
          name={name}
          first={first}
          last={last}
          onUp={() => form.items.move(item.key, -1)}
          onDown={() => form.items.move(item.key, 1)}
          onDuplicate={onDuplicate}
          onRemove={onRemove}
        />
      </div>
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-2">
        <Text variant="caption" tone="muted" aria-hidden>
          시작
        </Text>
        <DayTimeInputs
          label={`${name} 시작`}
          section={section}
          value={item.start}
          onChange={(start) =>
            update((i) => {
              i.start = start;
            })
          }
        />
        <Text variant="caption" tone="muted" aria-hidden>
          끝
        </Text>
        <DayTimeInputs
          label={`${name} 끝`}
          section={section}
          value={item.end}
          onChange={(end) =>
            update((i) => {
              i.end = end;
            })
          }
        />
      </div>
      {plain && form.tracks.length > 0 && (
        <TrackTargets form={form} item={item} name={name} />
      )}
      {plain && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={open}
            aria-controls={detailsId}
            aria-label={`${name} 자세히`}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? '접기' : '자세히'}
          </Button>
          {!open && summary.length > 0 && (
            <Text variant="caption" tone="muted">
              {summary.join(' · ')}
            </Text>
          )}
        </div>
      )}
      {plain && open && (
        <div id={detailsId} className="flex flex-col gap-3">
          <ItemDetails form={form} item={item} name={name} />
        </div>
      )}
      {!plain && (
        <Text variant="caption" tone="muted">
          쉬는 시간은 제목과 시각만 저장해요. 모든 트랙에 걸쳐 보여요
        </Text>
      )}
      {issues.length > 0 && (
        <ul className="flex flex-col gap-0.5">
          {issues.map((issue) => (
            <li key={issue}>
              <Text variant="caption" tone="destructive">
                {issue}
              </Text>
            </li>
          ))}
        </ul>
      )}
      {serverError && (
        <Text variant="caption" tone="destructive">
          {`저장하지 못했어요: ${serverError}`}
        </Text>
      )}
    </div>
  );
}

/**
 * 대상 트랙: 구분마다 여러 개(다른 구분끼리는 그리고, 같은 구분끼리는 또는). 비우면 공통 항목(모두).
 * 골라 담기 구분의 트랙을 고르면 참가자가 골라 담는 항목이다
 */
function TrackTargets({
  form,
  item,
  name,
}: {
  form: TimetableForm;
  item: DraftItem;
  name: string;
}) {
  const groups = form.activity.trackGroups.filter((g) =>
    g.tracks.some((t) => t.id),
  );
  const chosen = form.tracks.filter((t) => item.trackIds.includes(t.id));
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="sr-only">{`${name} 대상 트랙`}</legend>
      <Text variant="caption" tone="muted" aria-hidden>
        {chosen.length === 0
          ? '대상: 모두(공통 항목)'
          : `대상: ${chosen.map((t) => t.name).join(' · ')}`}
      </Text>
      <div className="flex flex-col gap-1.5">
        {groups.map((group) => (
          <div
            key={group.id ?? group.name}
            role="group"
            aria-label={`${name} 대상 ${group.name}`}
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5"
          >
            <Text
              variant="caption"
              tone="muted"
              className="w-full shrink-0 sm:w-40"
            >
              {`${group.name} (${TRACK_GROUP_MODE_LABELS[group.mode ?? 'APPLY']})`}
            </Text>
            {group.tracks.map(
              (track) =>
                track.id && (
                  <label
                    key={track.id}
                    className="flex items-center gap-2 text-body"
                  >
                    <Checkbox
                      checked={item.trackIds.includes(track.id)}
                      onCheckedChange={(checked) =>
                        form.items.toggleTrack(
                          item.key,
                          track.id!,
                          checked === true,
                        )
                      }
                    />
                    {track.name}
                  </label>
                ),
            )}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

/** 자세한 칸: 소개 · 장소 · 온라인 · 태그 · 표시 이름 · 추천 대상 · 발표자 · 파트 · 원문 링크 · 딸린 곳 */
function ItemDetails({
  form,
  item,
  name,
}: {
  form: TimetableForm;
  item: DraftItem;
  name: string;
}) {
  const update = (mutate: (item: DraftItem) => void) =>
    form.items.update(item.key, mutate);
  const tags = parseTags(item.tags);
  const suggestions = form.usedTags.filter((tag) => !tags.includes(tag));
  return (
    <>
      <FieldGroup>
        <LongField
          label="소개"
          value={item.description}
          maxLength={LIMITS.description}
          placeholder="(선택)"
          onChange={(description) =>
            update((i) => {
              i.description = description;
            })
          }
        />
      </FieldGroup>
      <div className="flex flex-col gap-3">
        <PlacePicker
          labelPrefix={name}
          address={item.place.address}
          name={item.place.name}
          lat={coordOf(item.place.lat)}
          lng={coordOf(item.place.lng)}
          onChange={(change) =>
            update((i) => {
              const { item: found } = change;
              if (found) {
                if (i.place.name.trim() === '' && found.name)
                  i.place.name = found.name;
                i.place.address = found.address;
              }
              // 상세주소(동 · 층 · 호)를 붙인 새 이름
              if (change.name !== undefined) i.place.name = change.name;
              i.place.lat = change.lat === null ? '' : String(change.lat);
              i.place.lng = change.lng === null ? '' : String(change.lng);
            })
          }
        />
        <FieldGroup>
          <LineField
            label="장소 이름"
            value={item.place.name}
            placeholder="그랜드볼룸, 2층 201호 (선택: 비우면 트랙 · 일정 · 활동의 장소)"
            onChange={(value) =>
              update((i) => {
                i.place.name = value;
              })
            }
          />
          <LineField
            label="주소"
            value={item.place.address}
            placeholder="(선택)"
            hint={PLACE_ADDRESS_HINT}
            onChange={(value) =>
              update((i) => {
                // 주소 글자를 직접 고치면 옛 핀이 어긋나지 않게 좌표를 비운다(저장할 때 서버가 다시 찾는다)
                i.place.address = value;
                i.place.lat = '';
                i.place.lng = '';
              })
            }
          />
        </FieldGroup>
      </div>
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-body">
          <Switch
            aria-label={`${name} 온라인`}
            checked={item.online}
            onCheckedChange={(online) =>
              update((i) => {
                i.online = online;
              })
            }
          />
          온라인
        </label>
        {item.online && (
          <FieldGroup>
            <LineField
              label="접속 링크"
              type="url"
              value={item.onlineUrl}
              maxLength={LIMITS.url}
              placeholder="https:// (확정된 참가자에게만, 대상 트랙이 있으면 그 트랙에만 보여요)"
              onChange={(value) =>
                update((i) => {
                  i.onlineUrl = value;
                })
              }
            />
          </FieldGroup>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <FieldGroup>
          <LineField
            label="태그"
            value={item.tags}
            placeholder={`쉼표로 나눠 ${LIMITS.tags}개까지 (AI/ML, 백엔드)`}
            onChange={(value) =>
              update((i) => {
                i.tags = value;
              })
            }
          />
        </FieldGroup>
        {suggestions.length > 0 && tags.length < LIMITS.tags && (
          <div className="flex flex-wrap items-center gap-1.5 px-1">
            <Text variant="caption" tone="muted">
              쓴 태그
            </Text>
            {suggestions.map((tag) => (
              <Button
                key={tag}
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${name} 태그 ${tag} 붙이기`}
                onClick={() =>
                  update((i) => {
                    i.tags = [...parseTags(i.tags), tag].join(', ');
                  })
                }
              >
                {`+ ${tag}`}
              </Button>
            ))}
          </div>
        )}
      </div>
      <FieldGroup>
        <LineField
          label="표시 이름"
          value={item.label}
          maxLength={LIMITS.label}
          placeholder="공통 항목의 트랙 이름 자리 (KEYNOTE, 선택)"
          onChange={(value) =>
            update((i) => {
              i.label = value;
            })
          }
        />
        <LineField
          label="추천 대상"
          value={item.audience}
          maxLength={LIMITS.audience}
          placeholder="(선택)"
          onChange={(value) =>
            update((i) => {
              i.audience = value;
            })
          }
        />
        <LineField
          label="원문 링크"
          type="url"
          value={item.sourceUrl}
          maxLength={LIMITS.url}
          placeholder="https:// (선택)"
          onChange={(value) =>
            update((i) => {
              i.sourceUrl = value;
            })
          }
        />
      </FieldGroup>
      <SpeakersField
        name={name}
        speakers={item.speakers}
        onChange={(speakers) =>
          update((i) => {
            i.speakers = speakers;
          })
        }
      />
      <Parts form={form} item={item} name={name} />
      {form.sections.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <Text variant="caption" tone="muted" aria-hidden>
            딸린 곳
          </Text>
          <Select
            value={item.section}
            onValueChange={(section) => form.items.moveTo(item.key, section)}
          >
            <SelectTrigger aria-label={`${name} 딸린 곳`} className="w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {form.sections.map((section) => (
                <SelectItem key={section.key} value={section.key}>
                  {sectionName(section)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}

/** 파트(10개까지): 한 시간대에 여럿이 이어서 발표할 때. 파트마다 제목 · 소개 · 발표자 */
function Parts({
  form,
  item,
  name,
}: {
  form: TimetableForm;
  item: DraftItem;
  name: string;
}) {
  const addId = useId();
  const setParts = (parts: DraftPart[]) =>
    form.items.update(item.key, (i) => {
      i.parts = parts;
    });
  const set = (key: string, patch: Partial<DraftPart>) =>
    setParts(item.parts.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  const move = (index: number, dir: -1 | 1) => {
    const next = [...item.parts];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    setParts(next);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="caption" tone="muted" className="flex-1">
          파트 (한 시간대에 여럿이 이어서 발표할 때)
        </Text>
        <Button
          id={addId}
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          aria-label={`${name} 파트 추가`}
          aria-disabled={item.parts.length >= LIMITS.parts}
          className="aria-disabled:opacity-50"
          onClick={() =>
            item.parts.length < LIMITS.parts &&
            setParts([...item.parts, emptyPart()])
          }
        >
          파트
        </Button>
      </div>
      {item.parts.length > 0 && (
        <ol className="flex flex-col gap-2">
          {item.parts.map((part, index) => {
            const partName = `${name} ${index + 1}번 파트`;
            return (
              <li
                key={part.key}
                className="flex flex-col gap-2 rounded-md border border-border p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    aria-label={`${partName} 제목`}
                    value={part.title}
                    placeholder="파트 제목"
                    maxLength={LIMITS.title}
                    autoComplete="off"
                    onChange={(e) => set(part.key, { title: e.target.value })}
                    className="h-10 min-w-48 flex-1 rounded-md border border-border px-3"
                  />
                  <RowActions
                    name={partName}
                    first={index === 0}
                    last={index === item.parts.length - 1}
                    onUp={() => move(index, -1)}
                    onDown={() => move(index, 1)}
                    onRemove={() => {
                      setParts(item.parts.filter((p) => p.key !== part.key));
                      requestAnimationFrame(() =>
                        document.getElementById(addId)?.focus(),
                      );
                    }}
                  />
                </div>
                <FieldGroup>
                  <LongField
                    label="파트 소개"
                    value={part.description}
                    maxLength={LIMITS.description}
                    placeholder="(선택)"
                    onChange={(description) => set(part.key, { description })}
                  />
                </FieldGroup>
                <SpeakersField
                  name={partName}
                  speakers={part.speakers}
                  onChange={(speakers) => set(part.key, { speakers })}
                />
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

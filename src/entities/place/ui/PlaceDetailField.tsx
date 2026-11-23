'use client';

import { useId, useMemo, useState } from 'react';
import {
  Button,
  cn,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
} from '@dearby/design-system';
import { usePlaceDetails } from '../api/place';
import { matchUnits, PLACE_DETAIL_MAX } from '../lib/detail';

/** 한 번에 보일 층 · 호 후보 수(나머지는 글자를 적어 좁힌다) */
const SHOWN = 30;

/**
 * 상세주소(동 · 층 · 호): 고른 건물의 후보(도로명주소 상세주소)에서 고르거나 직접 적는다.
 * buildingId가 없으면(OSM 결과 · 상세주소 키 없음) 직접 적는 칸만 보인다. 고르거나 적으면 onApply로 알리고,
 * 쓰는 쪽(PlacePicker)이 장소 이름 뒤에 붙인다. 동이 여럿인 건물은 동부터 고른다
 */
export function PlaceDetailField({
  labelPrefix,
  buildingId,
  buildingName,
  applied,
  onApply,
}: {
  labelPrefix: string;
  buildingId: string | null;
  /** 고른 건물 이름(안내 문장에만 쓴다) */
  buildingName: string | null;
  /** 지금 장소 이름에 붙어 있는 상세주소 */
  applied: string | null;
  onApply: (detail: string) => void;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [dong, setDong] = useState<string | null>(null);
  const [text, setText] = useState(applied ?? '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const first = usePlaceDetails(buildingId, null);
  const byDong = usePlaceDetails(buildingId, dong, dong !== null);
  const dongs = first.data?.dongs ?? [];
  const current = dong === null ? first : byDong;
  const units = useMemo(() => current.data?.units ?? [], [current.data]);
  const matched = useMemo(() => matchUnits(units, text), [units, text]);
  const matches = matched.slice(0, SHOWN);
  const showList = open && matches.length > 0;
  const needDong = dongs.length > 1 && dong === null;

  const apply = (detail: string) => {
    const value = detail.trim().slice(0, PLACE_DETAIL_MAX);
    if (!value) return;
    onApply(value);
    setText(value);
    setOpen(false);
    setActive(-1);
  };

  const status =
    buildingId === null
      ? ''
      : current.isFetching
        ? '상세주소 후보를 찾는 중이에요'
        : current.isError
          ? '상세주소 후보를 불러오지 못했어요. 직접 적어 주세요'
          : needDong
            ? '동을 고르면 층 · 호 후보를 보여 드려요'
            : units.length === 0
              ? '이 건물은 상세주소 후보가 없어요. 직접 적어 주세요'
              : matched.length === 0
                ? '맞는 후보가 없어요. 적은 그대로 붙일 수 있어요'
                : `${matched.length === units.length ? '후보' : `맞는 후보 ${matched.length}곳 · 전체`} ${units.length}곳${current.data?.truncated ? ' 이상' : ''}. 적으면 좁혀지고, 방향키와 Enter로 골라요`;

  return (
    <div className="flex flex-col gap-2 rounded-[12px] border border-border p-3">
      {dongs.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <Text variant="caption" tone="muted" id={`${id}-dongs`}>
            {`${buildingName ? `${buildingName}의 ` : ''}동`}
          </Text>
          <div
            role="group"
            aria-labelledby={`${id}-dongs`}
            className="flex max-h-[136px] flex-wrap gap-1.5 overflow-y-auto p-0.5"
          >
            {dongs.map((d) => (
              <Button
                key={d.name}
                type="button"
                size="sm"
                variant={d.name === dong ? 'default' : 'outline'}
                aria-pressed={d.name === dong}
                onClick={() => {
                  setDong(d.name);
                  setText(d.label);
                  setActive(-1);
                  setOpen(true);
                }}
              >
                {d.label}
              </Button>
            ))}
          </div>
        </div>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-detail`}>
            {`${labelPrefix}상세주소 (동 · 층 · 호)`}
          </FieldLabel>
          <div
            className="flex items-center gap-2"
            data-esc-local={showList ? '' : undefined}
          >
            <Input
              id={`${id}-detail`}
              className="min-w-0 flex-1"
              role={buildingId ? 'combobox' : undefined}
              aria-expanded={buildingId ? showList : undefined}
              aria-controls={buildingId ? listId : undefined}
              aria-autocomplete={buildingId ? 'list' : undefined}
              aria-activedescendant={
                showList && active >= 0 ? `${id}-u${active}` : undefined
              }
              aria-describedby={`${id}-status`}
              value={text}
              maxLength={PLACE_DETAIL_MAX}
              placeholder="예: 3층 302호"
              autoComplete="off"
              onChange={(e) => {
                setText(e.target.value);
                setActive(-1);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={(e) => {
                // 폼 안이라 Enter가 저장을 누르지 않게 늘 막는다. 고른 후보가 없으면 적은 그대로 붙인다
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const unit = showList ? matches[active] : undefined;
                  apply(unit ? unit.label : text);
                } else if (e.key === 'Escape') {
                  if (showList) {
                    e.preventDefault();
                    e.stopPropagation();
                    setOpen(false);
                    setActive(-1);
                  }
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  if (matches.length === 0) return;
                  e.preventDefault();
                  setOpen(true);
                  const step = e.key === 'ArrowDown' ? 1 : -1;
                  setActive((now) =>
                    now === -1
                      ? step === 1
                        ? 0
                        : matches.length - 1
                      : (now + step + matches.length) % matches.length,
                  );
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={text.trim() === '' || text.trim() === applied}
              onClick={() => apply(text)}
            >
              이름에 붙이기
            </Button>
          </div>
        </Field>
      </FieldGroup>
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label={`${labelPrefix}상세주소 후보`}
          className="flex max-h-[220px] flex-col overflow-y-auto rounded-[12px] border border-border p-1"
        >
          {matches.map((unit, i) => (
            <li
              key={unit.label}
              id={`${id}-u${i}`}
              role="option"
              aria-selected={i === active}
              // 입력 칸이 초점을 잃기 전에 고르게 한다
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => apply(unit.label)}
              onMouseMove={() => setActive(i)}
              className={cn(
                'cursor-pointer rounded-[8px] px-3 py-2',
                i === active && 'bg-accent',
              )}
            >
              <Text variant="body">{unit.label}</Text>
            </li>
          ))}
        </ul>
      )}
      <Text
        id={`${id}-status`}
        variant="caption"
        tone="muted"
        role="status"
        aria-live="polite"
      >
        {applied
          ? `장소 이름 뒤에 "${applied}"를 붙였어요. ${status}`.trim()
          : status ||
            '건물 안의 위치를 적으면 장소 이름 뒤에 붙여요 (예: 3층 302호)'}
      </Text>
    </div>
  );
}

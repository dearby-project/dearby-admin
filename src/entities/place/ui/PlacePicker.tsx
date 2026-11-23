'use client';

import { useEffect, useId, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Button,
  cn,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
} from '@dearby/design-system';
import { ApiError } from '@/shared/api';
import { useDebouncedValue } from '@/shared/lib';
import {
  PLACE_SEARCH_MAX,
  PLACE_SEARCH_MIN,
  reversePlace,
  usePlaceFeatures,
  usePlaceSearch,
} from '../api/place';
import { withDetail } from '../lib/detail';
import type { PlaceChange, PlaceItem } from '../model/types';
import { PlaceDetailField } from './PlaceDetailField';

// Leaflet은 브라우저에서만 돌아서 지도는 서버에서 그리지 않는다
const PlaceMap = dynamic(() => import('@/shared/ui/place-map'), {
  ssr: false,
  loading: () => <MapBox />,
});

const MAP_HEIGHT = 'h-[220px]';

function MapBox({ children }: { children?: React.ReactNode }) {
  return (
    <div
      className={cn(
        MAP_HEIGHT,
        'w-full overflow-hidden rounded-[12px] border border-border',
      )}
    >
      {children}
    </div>
  );
}

/** 검색 오류의 안내 문장(서버 429 PLACE_SEARCH_RATE_LIMITED, 502 UPSTREAM_FAILED) */
function searchErrorText(error: unknown) {
  if (error instanceof ApiError && error.status === 429)
    return '검색을 너무 자주 했어요. 잠시 뒤에 다시 찾아 주세요';
  return '주소 검색이 지금 되지 않아요. 주소를 글자로 적거나 지도에서 위치를 찍어 주세요';
}

/**
 * 장소 고르기: 주소 검색(입력이 멈추면 후보를 보이는 자동완성, 결과에서 고르기) + 상세주소(동 · 층 · 호) +
 * 지도 미리보기(핀을 끌거나 지도를 눌러 위치 고르기) + 핀 지우기.
 * 주소 · 이름 · 짧은 꼴 같은 글 칸은 쓰는 화면이 그리고, 이 부품은 바뀐 것만 onChange로 알린다:
 * 검색에서 고르면 item(주소 · 좌표)과 좌표, 지도에서 찍으면 좌표(주소 칸이 비어 있던 처음 한 번은 역지오코딩한 item도),
 * 핀을 지우면 좌표 둘 다 null, 상세주소를 붙이면 새 장소 이름(name). 쓰는 쪽이 칸에 옮겨 담는다.
 * address는 지금 주소 칸의 글자다: 비어 있을 때 지도에서 처음 찍은 경우에만 주소를 찾아 채운다(이미 있으면 핀만 옮긴다).
 * name(지금 장소 이름 칸의 글자)을 주면 검색에서 고른 뒤 상세주소 칸을 보인다(장소 이름이 없는 조직 주소는 주지 않는다)
 */
export function PlacePicker({
  labelPrefix,
  address,
  name,
  lat,
  lng,
  onChange,
}: {
  /** 화면 읽기에만 붙는 이름 앞말(트랙 · 일정 같은 곳에서 칸 이름이 겹치지 않게) */
  labelPrefix?: string;
  address: string;
  name?: string;
  lat: number | null;
  lng: number | null;
  onChange: (change: PlaceChange) => void;
}) {
  const latest = useRef({ address, name, lat, lng, onChange });
  useEffect(() => {
    latest.current = { address, name, lat, lng, onChange };
  });
  const [note, setNote] = useState<string | null>(null);
  /** 검색에서 고른 건물(상세주소 칸을 이 건물로 다시 그린다), 그 이름에 붙인 상세주소, 이 부품이 채운 장소 이름 */
  const [picked, setPicked] = useState<{
    key: number;
    item: PlaceItem;
    applied: string | null;
    filled: string | null;
  } | null>(null);
  const features = usePlaceFeatures();
  const prefix = labelPrefix ? `${labelPrefix} ` : '';
  const hasPin = lat !== null && lng !== null;

  const select = (item: PlaceItem) => {
    setNote(
      item.lat === null
        ? '이 주소는 위치를 찾지 못했어요. 아래 지도에서 위치를 찍어 주세요'
        : null,
    );
    const now = latest.current;
    // 장소 이름이 앞서 고른 건물로 채운 그대로(상세주소 포함)면 새 건물 이름으로 바꾼다. 사람이 고친 이름은 두고 쓰는 쪽 규칙을 따른다
    const replace =
      picked !== null &&
      now.name !== undefined &&
      now.name.trim() === (picked.filled ?? picked.item.name ?? '').trim();
    setPicked((before) => ({
      key: (before?.key ?? 0) + 1,
      item,
      applied: null,
      filled: replace || !now.name?.trim() ? item.name : null,
    }));
    onChange({
      lat: item.lat,
      lng: item.lng,
      item,
      ...(replace && { name: item.name ?? '' }),
    });
  };

  // 상세주소를 장소 이름 뒤에 붙인다(앞서 붙인 것은 바꾼다). 좌표는 건물 좌표 그대로다
  const applyDetail = (detail: string) => {
    if (!picked) return;
    const now = latest.current;
    const nextName = withDetail(
      now.name ?? '',
      picked.applied,
      detail,
      picked.item.name,
    );
    setPicked({ ...picked, applied: detail, filled: nextName });
    now.onChange({ lat: now.lat, lng: now.lng, name: nextName });
  };

  const pick = (nextLat: number, nextLng: number) => {
    setNote(null);
    // 소수점 7자리(약 1cm)면 충분하다
    const at = { lat: round(nextLat), lng: round(nextLng) };
    const first = latest.current.address.trim() === '';
    onChange(at);
    if (!first) return;
    void reversePlace(at.lat, at.lng)
      .then((item) => {
        const now = latest.current;
        // 기다리는 동안 사람이 주소를 적었거나 핀을 다시 옮겼으면 덮지 않는다
        if (
          now.address.trim() !== '' ||
          now.lat !== at.lat ||
          now.lng !== at.lng
        )
          return;
        if (item) now.onChange({ ...at, item: { ...item, ...at } });
        else setNote('이 자리의 주소를 찾지 못했어요. 주소를 직접 적어 주세요');
      })
      .catch(() => {
        setNote('이 자리의 주소를 찾지 못했어요. 주소를 직접 적어 주세요');
      });
  };

  const clear = () => {
    setNote(null);
    onChange({ lat: null, lng: null });
  };

  return (
    <div className="flex flex-col gap-2">
      <PlaceSearch
        labelPrefix={prefix}
        autocomplete={features.autocomplete}
        onSelect={select}
      />
      {picked && name !== undefined && (
        <PlaceDetailField
          key={picked.key}
          labelPrefix={prefix}
          buildingId={
            features.details ? (picked.item.buildingId ?? null) : null
          }
          buildingName={picked.item.name}
          applied={picked.applied}
          onApply={applyDetail}
        />
      )}
      <MapBox>
        <PlaceMap
          lat={lat}
          lng={lng}
          onPick={pick}
          label={`${prefix}장소 지도`}
          className="h-full w-full"
        />
      </MapBox>
      <div className="flex items-center justify-between gap-2">
        <Text
          variant="caption"
          tone="muted"
          className="min-w-0"
          role="status"
          aria-live="polite"
        >
          {note ??
            (hasPin
              ? '핀을 끌거나 지도를 눌러, 또는 핀에 포커스를 두고 방향키로 위치를 옮길 수 있어요'
              : '지도를 눌러 위치를 찍을 수 있어요')}
        </Text>
        {hasPin && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`${prefix}핀 지우기`}
            onClick={clear}
          >
            핀 지우기
          </Button>
        )}
      </div>
    </div>
  );
}

const round = (value: number) => Math.round(value * 1e7) / 1e7;

/**
 * 주소 검색 칸(combobox) + 결과 목록(listbox). 결과는 칸 아래에 이어 붙는다(시트 안에서 잘리지 않게 띄우지 않는다).
 * autocomplete면 입력이 300ms 멈출 때마다(2자 이상) 도로명주소 후보를 보이고, Enter는 더 넓은 검색(OSM까지)이다.
 * 서버가 Nominatim으로만 찾을 수 있으면(도로명주소 키 없음) 자동완성을 하지 않고 Enter를 눌러야 찾는다(초당 1회 이용 정책)
 */
function PlaceSearch({
  labelPrefix,
  autocomplete,
  onSelect,
}: {
  labelPrefix: string;
  autocomplete: boolean;
  onSelect: (item: PlaceItem) => void;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [text, setText] = useState('');
  const [active, setActive] = useState(-1);
  const [dismissed, setDismissed] = useState(false);
  /** Enter로 찾은 검색어. 칸의 글자가 이것과 같은 동안은 Enter 검색의 결과를 보인다 */
  const [submitted, setSubmitted] = useState<string | null>(null);
  const trimmed = text.trim();
  const full = submitted !== null && submitted === trimmed;
  // 입력마다 서버를 부르지 않는다: 300ms 멈추면, 2자 이상일 때만
  const q = useDebouncedValue(trimmed, 300);
  const auto = usePlaceSearch(autocomplete && !full ? q : '', {
    autocomplete: true,
  });
  const manual = usePlaceSearch(full ? trimmed : '');
  const search = full ? manual : auto;
  const long = trimmed.length >= PLACE_SEARCH_MIN;
  const waiting = full
    ? manual.isFetching
    : autocomplete && long && (q !== trimmed || auto.isFetching);
  // 결과는 검색어별로 들고 있어, 지금 칸의 글자와 같은 검색어의 결과만 보인다(늦게 온 이전 응답이 덮지 않는다)
  const current = full || (autocomplete && q === trimmed);
  const items = current ? (search.data?.items ?? []) : [];
  const open = !dismissed && long;
  const showItems = open && !waiting && items.length > 0;

  const choose = (item: PlaceItem) => {
    onSelect(item);
    setText('');
    setActive(-1);
    setSubmitted(null);
    setDismissed(true);
  };

  const status = !open
    ? ''
    : waiting
      ? '찾는 중이에요'
      : current && search.isError
        ? searchErrorText(search.error)
        : !current
          ? '다 적었으면 Enter를 눌러 찾아 주세요'
          : items.length === 0
            ? full
              ? '찾은 곳이 없어요. 주소를 글자로 적거나 지도에서 위치를 찍어 주세요'
              : '바로 찾은 곳이 없어요. Enter를 누르면 더 넓게 찾아요'
            : `${items.length}곳을 찾았어요. 방향키로 고르고 Enter를 눌러 주세요`;

  return (
    <div className="flex flex-col gap-2">
      <FieldGroup>
        <Field>
          <FieldLabel
            htmlFor={`${id}-q`}
          >{`${labelPrefix}주소 검색`}</FieldLabel>
          <div data-esc-local={open ? '' : undefined}>
            <Input
              id={`${id}-q`}
              role="combobox"
              aria-expanded={showItems}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                showItems && active >= 0 ? `${id}-o${active}` : undefined
              }
              value={text}
              maxLength={PLACE_SEARCH_MAX}
              placeholder="도로명 · 지번 · 건물 이름으로 찾기 (예: 판교역로 166)"
              enterKeyHint="search"
              autoComplete="off"
              onChange={(e) => {
                setText(e.target.value);
                setActive(-1);
                setDismissed(false);
              }}
              onFocus={() => setDismissed(false)}
              onKeyDown={(e) => {
                // 폼 안이라 Enter가 저장을 누르지 않게 늘 막는다
                // 고른 결과가 없으면 Enter는 지금 글자로 검색한다(자동완성이 못 찾은 곳은 OSM까지 넓혀 찾는다)
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const item = showItems ? items[active] : undefined;
                  if (item) choose(item);
                  else if (long && !full) {
                    setSubmitted(trimmed);
                    setActive(-1);
                    setDismissed(false);
                  }
                } else if (e.key === 'Escape') {
                  if (open) {
                    e.preventDefault();
                    e.stopPropagation();
                    setDismissed(true);
                    setActive(-1);
                  }
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  if (!showItems) return;
                  e.preventDefault();
                  const step = e.key === 'ArrowDown' ? 1 : -1;
                  setActive((now) =>
                    now === -1
                      ? step === 1
                        ? 0
                        : items.length - 1
                      : (now + step + items.length) % items.length,
                  );
                }
              }}
            />
          </div>
        </Field>
      </FieldGroup>
      <Text
        variant="caption"
        tone="muted"
        role="status"
        aria-live="polite"
        className={open ? '' : 'sr-only'}
      >
        {status}
      </Text>
      {showItems && (
        <>
          <ul
            id={listId}
            role="listbox"
            aria-label={`${labelPrefix}주소 검색 결과`}
            className="flex max-h-[260px] flex-col overflow-y-auto rounded-[12px] border border-border p-1"
          >
            {items.map((item, i) => (
              <li
                key={`${item.address}-${item.lat}-${item.lng}-${i}`}
                id={`${id}-o${i}`}
                role="option"
                aria-selected={i === active}
                // 입력 칸이 초점을 잃기 전에 고르게 한다
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(item)}
                onMouseMove={() => setActive(i)}
                className={cn(
                  'flex cursor-pointer flex-col rounded-[8px] px-3 py-2',
                  i === active && 'bg-accent',
                )}
              >
                {item.name && (
                  <Text variant="body" weight="semibold">
                    {item.name}
                  </Text>
                )}
                <Text variant="body">{item.address}</Text>
                {item.jibunAddress && (
                  <Text variant="caption" tone="muted">
                    {item.jibunAddress}
                  </Text>
                )}
              </li>
            ))}
          </ul>
          {search.data?.source === 'OSM' && (
            <Text variant="caption" tone="muted">
              {'검색 © '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                OpenStreetMap 기여자
              </a>
            </Text>
          )}
        </>
      )}
    </div>
  );
}

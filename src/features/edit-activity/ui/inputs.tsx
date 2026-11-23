import { useId } from 'react';
import {
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
  Textarea,
} from '@dearby/design-system';
import {
  PLACE_ADDRESS_HINT,
  PlacePicker,
  type PlaceChange,
} from '@/entities/place';
import type { DraftPlace, DraftRange } from '../lib/draft';

// 편집기 틀(묶음 카드 · 줄 버튼 · 초점 옮기기 · 절 안 오류)은 시간표 편집기와 함께 쓰려고 shared/ui로 옮겼다
// 날짜와 시각 한 칸은 과제 시트와 함께 쓰려고 shared/ui로 옮겼다
import { DateTimeInputs } from '@/shared/ui';
export {
  DateTimeInputs,
  focusRow,
  focusSoon,
  RowActions,
  Section,
  SectionError,
} from '@/shared/ui';

/** 화면 읽기에만 붙는 칸 이름 앞말(항목 덮어쓰기 칸이 기본값 칸과 같은 이름으로 들리지 않게) */
const Prefix = ({ text }: { text?: string }) =>
  text ? <span className="sr-only">{`${text} `}</span> : null;

/** 기간(시작 · 끝). 한쪽만 알면 한쪽만 넣는다 */
export function RangeFields({
  label,
  labelPrefix,
  value,
  onChange,
}: {
  label: string;
  labelPrefix?: string;
  value: DraftRange;
  onChange: (value: DraftRange) => void;
}) {
  const id = useId();
  const full = labelPrefix ? `${labelPrefix} ${label}` : label;
  return (
    <fieldset className="flex flex-col gap-2">
      <legend id={id} className="mb-2 px-4 text-caption text-muted-foreground">
        <Prefix text={labelPrefix} />
        {label}
      </legend>
      <div className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-2 px-4">
        <Text variant="caption" tone="muted" aria-hidden>
          시작
        </Text>
        <DateTimeInputs
          label={`${full} 시작`}
          value={value.from}
          onChange={(from) => onChange({ ...value, from })}
        />
        <Text variant="caption" tone="muted" aria-hidden>
          끝
        </Text>
        <DateTimeInputs
          label={`${full} 끝`}
          value={value.to}
          onChange={(to) => onChange({ ...value, to })}
        />
      </div>
    </fieldset>
  );
}

/** 주소 검색 · 지도에서 고른 바뀜을 장소 초안에 옮긴다(이름은 비어 있을 때만, 짧은 꼴은 알 때만 채운다) */
function applyPlace(value: DraftPlace, change: PlaceChange): DraftPlace {
  const { item } = change;
  return {
    ...value,
    ...(item && {
      name: value.name.trim() === '' ? (item.name ?? value.name) : value.name,
      address: item.address,
      short: item.short ?? value.short,
    }),
    // 상세주소(동 · 층 · 호)를 붙인 새 이름
    ...(change.name !== undefined && { name: change.name }),
    lat: change.lat === null ? '' : String(change.lat),
    lng: change.lng === null ? '' : String(change.lng),
  };
}

const numberOf = (value: string) =>
  value.trim() === '' || Number.isNaN(Number(value)) ? null : Number(value);

/**
 * 장소(모두 선택): 주소 검색 + 지도(핀 끌기 · 누르기) 아래에 이름 · 주소 · 짧은 꼴. 칸이 모두 비면 장소가 없는 것이다.
 * 위도 · 경도는 입력 칸이 아니라 핀이다. 주소 글자를 직접 고치면 옛 핀이 어긋나지 않게 좌표를 비운다(저장할 때 서버가 다시 찾는다)
 */
export function PlaceFields({
  labelPrefix,
  value,
  onChange,
}: {
  labelPrefix?: string;
  value: DraftPlace;
  onChange: (value: DraftPlace) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-3">
      <PlacePicker
        labelPrefix={labelPrefix}
        address={value.address}
        name={value.name}
        lat={numberOf(value.lat)}
        lng={numberOf(value.lng)}
        onChange={(change) => onChange(applyPlace(value, change))}
      />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`${id}-name`}>
            <Prefix text={labelPrefix} />
            장소 이름
          </FieldLabel>
          <Input
            id={`${id}-name`}
            value={value.name}
            placeholder="(선택)"
            autoComplete="off"
            onChange={(e) => onChange({ ...value, name: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-address`}>
            <Prefix text={labelPrefix} />
            주소
          </FieldLabel>
          <Input
            id={`${id}-address`}
            value={value.address}
            placeholder="(선택)"
            autoComplete="off"
            aria-describedby={`${id}-address-hint`}
            onChange={(e) =>
              onChange({ ...value, address: e.target.value, lat: '', lng: '' })
            }
          />
          <Text id={`${id}-address-hint`} variant="caption" tone="muted">
            {PLACE_ADDRESS_HINT}
          </Text>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-short`}>
            <Prefix text={labelPrefix} />
            짧은 꼴
          </FieldLabel>
          <Input
            id={`${id}-short`}
            value={value.short}
            placeholder="예: 서울 관악구, 온라인 (선택)"
            autoComplete="off"
            onChange={(e) => onChange({ ...value, short: e.target.value })}
          />
        </Field>
      </FieldGroup>
    </div>
  );
}

/** 한 줄 글 칸 하나(FieldGroup 안) */
export function TextField({
  label,
  labelPrefix,
  value,
  onChange,
  placeholder,
  type,
  maxLength,
}: {
  label: string;
  labelPrefix?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'url';
  maxLength?: number;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        <Prefix text={labelPrefix} />
        {label}
      </FieldLabel>
      <Input
        id={id}
        type={type}
        inputMode={type}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

/** 한 줄에 하나인 글 줄 목록 칸(FieldGroup 안) */
export function LinesField({
  label,
  labelPrefix,
  value,
  onChange,
  placeholder = '한 줄에 하나 (선택)',
}: {
  label: string;
  labelPrefix?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        <Prefix text={labelPrefix} />
        {label}
      </FieldLabel>
      <Textarea
        id={id}
        value={value}
        rows={3}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

import { useId } from 'react';
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Text,
  Textarea,
  TimePicker,
} from '@dearby/design-system';
import type { DraftDateTime, DraftPlace, DraftRange } from '../lib/draft';

// 편집기 틀(묶음 카드 · 줄 버튼 · 초점 옮기기 · 절 안 오류)은 시간표 편집기와 함께 쓰려고 shared/ui로 옮겼다
export {
  focusRow,
  focusSoon,
  RowActions,
  Section,
  SectionError,
} from '@/shared/ui';

/** 화면 읽기에만 붙는 칸 이름 앞말(항목 덮어쓰기 칸이 기본값 칸과 같은 이름으로 들리지 않게) */
const Prefix = ({ text }: { text?: string }) =>
  text ? <span className="sr-only">{`${text} `}</span> : null;

/**
 * 날짜와 시각 한 칸: 날짜(yyyy-MM-dd, 연도가 보이게 브라우저 날짜 칸)와 시각(디자인 시스템 TimePicker).
 * 날짜를 비우면 시각도 비운다(서버는 날짜 없는 시각을 받지 않는다). 시각은 "시각 지우기"로 모름이 된다
 */
export function DateTimeInputs({
  label,
  value,
  onChange,
}: {
  label: string;
  value: DraftDateTime;
  onChange: (value: DraftDateTime) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="date"
        aria-label={`${label} 날짜`}
        value={value.date}
        min="1000-01-01"
        max="9999-12-31"
        onChange={(e) =>
          onChange(
            e.target.value === ''
              ? { date: '', time: '' }
              : { ...value, date: e.target.value },
          )
        }
        className="h-11 w-auto min-w-40 rounded-md border border-border px-3"
      />
      {value.date !== '' && (
        <>
          <TimePicker
            label={`${label} 시각`}
            value={value.time || undefined}
            placeholder="시각 모름"
            onChange={(time) => onChange({ ...value, time })}
            className="w-32"
          />
          {value.time !== '' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={`${label} 시각 지우기`}
              onClick={() => onChange({ ...value, time: '' })}
            >
              시각 지우기
            </Button>
          )}
        </>
      )}
    </div>
  );
}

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

const PLACE_FIELDS: {
  key: keyof DraftPlace;
  label: string;
  placeholder?: string;
}[] = [
  { key: 'name', label: '장소 이름' },
  { key: 'address', label: '주소' },
  { key: 'short', label: '짧은 꼴', placeholder: '예: 서울 관악구, 온라인' },
  { key: 'lat', label: '위도', placeholder: '예: 37.4936' },
  { key: 'lng', label: '경도', placeholder: '예: 126.9227' },
];

/** 장소 다섯 칸(모두 선택). 칸이 모두 비면 장소가 없는 것이다 */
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
    <FieldGroup>
      {PLACE_FIELDS.map(({ key, label, placeholder }) => (
        <Field key={key}>
          <FieldLabel htmlFor={`${id}-${key}`}>
            <Prefix text={labelPrefix} />
            {label}
          </FieldLabel>
          <Input
            id={`${id}-${key}`}
            value={value[key]}
            inputMode={key === 'lat' || key === 'lng' ? 'decimal' : undefined}
            placeholder={placeholder ? `${placeholder} (선택)` : '(선택)'}
            autoComplete="off"
            onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          />
        </Field>
      ))}
    </FieldGroup>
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

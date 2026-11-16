import { useId, type ReactNode } from 'react';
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

/** 편집기의 한 묶음(카드). 제목은 h2라 화면 읽기가 묶음 사이를 건너뛸 수 있다 */
export function Section({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 rounded-xl border border-border p-4 md:p-5"
    >
      <div className="flex min-h-9 flex-wrap items-center gap-2">
        <Text as="h2" id={id} variant="control" className="flex-1">
          {title}
        </Text>
        {actions}
      </div>
      {children}
    </section>
  );
}

/**
 * 더하기 · 빼기 뒤 초점 옮기기: 다시 그린 다음 그 줄(data-row)의 첫 컨트롤로, 줄이 없으면 fallback id로.
 * 빼면 버튼이 사라져 초점이 문서로 떨어지고, 더하면 새 줄이 어디 생겼는지 화면 읽기가 모르기 때문이다
 */
export function focusRow(key: string | null, fallback: string) {
  requestAnimationFrame(() => {
    const row =
      key &&
      document.querySelector<HTMLElement>(
        `[data-row="${key}"] :is(input, textarea, button)`,
      );
    (row || document.getElementById(fallback))?.focus();
  });
}

/** 다시 그린 다음 selector에 맞는 요소로 초점을 옮기고 보이게 한다 */
export function focusSoon(selector: string) {
  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>(selector);
    target?.focus();
    target?.scrollIntoView({ block: 'center' });
  });
}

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

/** 줄 순서 옮기기 · 빼기 버튼(목록의 한 줄) */
export function RowActions({
  name,
  first,
  last,
  onUp,
  onDown,
  onRemove,
  removable = true,
}: {
  /** 화면 읽기에 붙는 줄 이름("면접 일정") */
  name: string;
  /** false면 빼기를 막는다(묶음의 마지막 항목) */
  removable?: boolean;
  first: boolean;
  last: boolean;
  onUp: () => void;
  onDown: () => void;
  /** 누른 빼기 버튼을 받는다(되물을 때 초점을 돌려주려고) */
  onRemove: (button: HTMLElement) => void;
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${name} 위로`}
        aria-disabled={first}
        className="aria-disabled:opacity-50"
        onClick={() => !first && onUp()}
      >
        위로
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${name} 아래로`}
        aria-disabled={last}
        className="aria-disabled:opacity-50"
        onClick={() => !last && onDown()}
      >
        아래로
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="text-destructive aria-disabled:opacity-50"
        aria-label={`${name} 빼기`}
        aria-disabled={!removable}
        onClick={(e) => removable && onRemove(e.currentTarget)}
      >
        빼기
      </Button>
    </div>
  );
}

/** 서버 400 안내를 그 절 안에 보인다(아래 저장 줄에도 같은 안내가 있다) */
export function SectionError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text variant="caption" tone="destructive" className="px-1">
      {`저장하지 못했어요: ${message}`}
    </Text>
  );
}

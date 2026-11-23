import { useId } from 'react';
import {
  Button,
  Field,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
  Textarea,
  TimePicker,
} from '@dearby/design-system';
import { RowActions } from '@/shared/ui';
import {
  dateOf,
  dayCountOf,
  emptySpeaker,
  LIMITS,
  type DraftDayTime,
  type DraftSpeaker,
  type TimetableSectionInfo,
} from '../lib/draft';

const dayFormat = new Intl.DateTimeFormat('ko-KR', {
  month: 'long',
  day: 'numeric',
  weekday: 'short',
  timeZone: 'UTC',
});

/** "1일째 · 11월 16일 (월)". 시작 날짜를 모르면 "1일째" */
export function dayLabel(section: TimetableSectionInfo, day: number) {
  const date = dateOf(section, day);
  return date
    ? `${day + 1}일째 · ${dayFormat.format(new Date(`${date}T00:00:00Z`))}`
    : `${day + 1}일째`;
}

/**
 * 며칠째(전체 시간의 날마다, 모르면 31일까지)와 시각(디자인 시스템 TimePicker).
 * 하루짜리 전체 시간이어도 자정을 넘기는 끝을 고를 수 있게 하루를 더 둔다
 */
export function DayTimeInputs({
  label,
  section,
  value,
  onChange,
}: {
  label: string;
  section: TimetableSectionInfo;
  value: DraftDayTime;
  onChange: (value: DraftDayTime) => void;
}) {
  const count = Math.min(
    Math.max(dayCountOf(section) + 1, value.day + 1),
    LIMITS.day + 1,
  );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={String(value.day)}
        onValueChange={(day) => onChange({ ...value, day: Number(day) })}
      >
        <SelectTrigger aria-label={`${label} 날`} className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Array.from({ length: count }, (_, day) => (
            <SelectItem key={day} value={String(day)}>
              {dayLabel(section, day)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <TimePicker
        label={`${label} 시각`}
        value={value.time || undefined}
        placeholder="시각"
        onChange={(time) => onChange({ ...value, time })}
        className="w-28"
      />
    </div>
  );
}

/** 한 줄 글 칸(FieldGroup 안) */
export function LineField({
  label,
  value,
  onChange,
  placeholder,
  type,
  maxLength,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'url';
  maxLength?: number;
  /** 칸 아래 안내 한 줄 */
  hint?: string;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        inputMode={type}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && (
        <Text id={`${id}-hint`} variant="caption" tone="muted">
          {hint}
        </Text>
      )}
    </Field>
  );
}

/** 여러 줄 글 칸(FieldGroup 안) */
export function LongField({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        value={value}
        rows={3}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

/** 발표자 목록(10명까지): 이름(필수) · 소속 · 직함 · 한 줄 소개 · 사진 주소 */
export function SpeakersField({
  name,
  speakers,
  onChange,
}: {
  /** 화면 읽기에 붙는 앞말("2번 항목", "2번 항목 1번 파트") */
  name: string;
  speakers: DraftSpeaker[];
  onChange: (speakers: DraftSpeaker[]) => void;
}) {
  const addId = useId();
  const set = (key: string, patch: Partial<DraftSpeaker>) =>
    onChange(speakers.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const move = (index: number, dir: -1 | 1) => {
    const next = [...speakers];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Text variant="caption" tone="muted" className="flex-1">
          발표자
        </Text>
        <Button
          id={addId}
          type="button"
          variant="outline"
          size="sm"
          icon="add"
          aria-label={`${name} 발표자 추가`}
          aria-disabled={speakers.length >= LIMITS.speakers}
          className="aria-disabled:opacity-50"
          onClick={() =>
            speakers.length < LIMITS.speakers &&
            onChange([...speakers, emptySpeaker()])
          }
        >
          발표자
        </Button>
      </div>
      {speakers.length > 0 && (
        <ol className="flex flex-col gap-2">
          {speakers.map((speaker, index) => {
            const who = `${name} ${index + 1}번 발표자`;
            return (
              <li
                key={speaker.key}
                className="flex flex-col gap-2 rounded-md border border-border p-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    aria-label={`${who} 이름`}
                    value={speaker.name}
                    placeholder="이름"
                    maxLength={LIMITS.speakerName}
                    autoComplete="off"
                    onChange={(e) => set(speaker.key, { name: e.target.value })}
                    className="h-10 min-w-32 flex-1 rounded-md border border-border px-3"
                  />
                  <Input
                    aria-label={`${who} 소속 · 직함`}
                    value={speaker.affiliation}
                    placeholder="소속 · 직함 (선택)"
                    maxLength={LIMITS.speakerText}
                    autoComplete="off"
                    onChange={(e) =>
                      set(speaker.key, { affiliation: e.target.value })
                    }
                    className="h-10 min-w-40 flex-1 rounded-md border border-border px-3"
                  />
                  <RowActions
                    name={who}
                    first={index === 0}
                    last={index === speakers.length - 1}
                    onUp={() => move(index, -1)}
                    onDown={() => move(index, 1)}
                    onRemove={() => {
                      onChange(speakers.filter((s) => s.key !== speaker.key));
                      requestAnimationFrame(() =>
                        document.getElementById(addId)?.focus(),
                      );
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    aria-label={`${who} 한 줄 소개`}
                    value={speaker.bio}
                    placeholder="한 줄 소개 (선택)"
                    maxLength={LIMITS.speakerText}
                    autoComplete="off"
                    onChange={(e) => set(speaker.key, { bio: e.target.value })}
                    className="h-10 min-w-48 flex-[2] rounded-md border border-border px-3"
                  />
                  <Input
                    aria-label={`${who} 사진 주소`}
                    type="url"
                    inputMode="url"
                    value={speaker.imageUrl}
                    placeholder="사진 https:// (선택)"
                    autoComplete="off"
                    onChange={(e) =>
                      set(speaker.key, { imageUrl: e.target.value })
                    }
                    className="h-10 min-w-48 flex-1 rounded-md border border-border px-3"
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

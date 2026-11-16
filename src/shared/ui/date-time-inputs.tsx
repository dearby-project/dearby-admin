import { Button, Input, TimePicker } from '@dearby/design-system';

/** 날짜(yyyy-MM-dd)와 시각(HH:mm). 모르면 빈 글자 */
export type DateTimeDraft = { date: string; time: string };

/**
 * 날짜와 시각 한 칸: 날짜(yyyy-MM-dd, 연도가 보이게 브라우저 날짜 칸)와 시각(디자인 시스템 TimePicker).
 * 날짜를 비우면 시각도 비운다(서버는 날짜 없는 시각을 받지 않는다). 시각은 "시각 지우기"로 모름이 된다.
 * 활동 편집기 · 과제 시트가 함께 쓴다
 */
export function DateTimeInputs({
  label,
  value,
  onChange,
  invalid,
}: {
  label: string;
  value: DateTimeDraft;
  onChange: (value: DateTimeDraft) => void;
  invalid?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="date"
        aria-label={`${label} 날짜`}
        aria-invalid={invalid || undefined}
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

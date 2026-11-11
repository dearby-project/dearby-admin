import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@dearby/design-system';

// Radix Select는 빈 문자열 값을 쓸 수 없어 "비움"을 이 값으로 바꿔 쓴다
const NONE = '__none__';

/** 목록에서 고르는 칸. value가 ''이면 비운 것이고 noneLabel 항목으로 다시 비울 수 있다 */
export function OptionSelect<V extends string>({
  id,
  label,
  value,
  options,
  noneLabel,
  disabledValues = [],
  onChange,
}: {
  id?: string;
  /** 스크린리더용 이름 */
  label: string;
  value: V | '';
  options: { value: V; label: string }[];
  noneLabel: string;
  disabledValues?: V[];
  onChange: (value: V | '') => void;
}) {
  return (
    <Select
      value={value === '' ? NONE : value}
      onValueChange={(next) => onChange(next === NONE ? '' : (next as V))}
    >
      <SelectTrigger id={id} aria-label={label} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>{noneLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={disabledValues.includes(option.value)}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

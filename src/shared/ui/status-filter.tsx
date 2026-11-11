'use client';

import { ToggleGroup, ToggleGroupItem } from '@dearby/design-system';
import { STATUS_FILTERS, type StatusFilter } from '@/shared/lib';

/** 처리 상태 거르기(처리 전 · 처리함 · 기각 · 전체). 고른 것을 다시 누르면 풀리는 것을 막아 항상 하나가 골라져 있다 */
export function StatusFilterGroup({
  value,
  onChange,
  label,
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
  label: string;
}) {
  return (
    <ToggleGroup
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as StatusFilter);
      }}
      count={STATUS_FILTERS.length}
      index={STATUS_FILTERS.findIndex((f) => f.value === value)}
      className="w-full max-w-sm"
    >
      {STATUS_FILTERS.map((f) => (
        <ToggleGroupItem key={f.value} value={f.value}>
          {f.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

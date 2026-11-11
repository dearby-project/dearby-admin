import type { DateRange } from '../model/types';

const day = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  timeZone: 'UTC',
});

/** "2026. 10. 14. ~ 2026. 11. 8. 23:59". 모르는 쪽은 비우고, 둘 다 모르면 "없음" */
export function formatRange({ from, to }: DateRange) {
  const one = (value: DateRange['from']) =>
    value
      ? `${day.format(new Date(`${value.date}T00:00:00Z`))}${value.time ? ` ${value.time}` : ''}`
      : '';
  if (!from && !to) return '없음';
  return `${one(from)} ~ ${one(to)}`.trim();
}

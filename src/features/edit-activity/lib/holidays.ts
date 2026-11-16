import type { Holiday, HolidayInput } from '@/entities/activity';
import { newKey } from './draft';

// 쉬는 날 절의 초안과 본문(서버 "쉬는 날과 회차 예외" 쉬는 날). 통째로 바꾸기라 받은 id를 실어 보낸다

export const HOLIDAY_MAX = 100;
export const HOLIDAY_NAME_MAX = 30;

/** 하루면 to를 비운다(서버는 to를 빼면 from과 같은 날로 둔다) */
export type DraftHoliday = {
  key: string;
  id?: string;
  from: string;
  to: string;
  name: string;
};

export const toDraftHoliday = (holiday: Holiday): DraftHoliday => ({
  key: holiday.id,
  id: holiday.id,
  from: holiday.from,
  to: holiday.to === holiday.from ? '' : holiday.to,
  name: holiday.name ?? '',
});

export const newHoliday = (from = '', name = ''): DraftHoliday => ({
  key: newKey(),
  from,
  to: '',
  name,
});

export function toHolidayInput(draft: DraftHoliday): HolidayInput {
  const name = draft.name.trim();
  return {
    ...(draft.id && { id: draft.id }),
    from: draft.from,
    ...(draft.to !== '' && draft.to !== draft.from && { to: draft.to }),
    ...(name && { name }),
  };
}

/** 저장을 막는 문제(서버 400과 같은 규칙) */
export function holidayProblems(drafts: DraftHoliday[]) {
  const problems: string[] = [];
  if (drafts.length > HOLIDAY_MAX)
    problems.push(`쉬는 날은 ${HOLIDAY_MAX}개까지예요`);
  if (drafts.some((d) => d.from === ''))
    problems.push('쉬는 날마다 날짜를 넣어 주세요');
  if (drafts.some((d) => d.from !== '' && d.to !== '' && d.to < d.from))
    problems.push('기간의 끝이 시작보다 앞서요');
  if (drafts.some((d) => d.name.trim().length > HOLIDAY_NAME_MAX))
    problems.push(`이름은 ${HOLIDAY_NAME_MAX}자까지예요`);
  return problems;
}

/** 날짜가 이미 쉬는 날(하루 · 기간)에 들어 있는지 */
export const coveredBy = (drafts: DraftHoliday[], date: string) =>
  drafts.some(
    (d) => d.from !== '' && d.from <= date && date <= (d.to || d.from),
  );

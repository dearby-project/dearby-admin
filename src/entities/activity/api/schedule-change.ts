import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, errorMessage } from '@/shared/api';
import { authorizedFetch } from '@/entities/session';
import type {
  Activity,
  HolidayCandidate,
  HolidayInput,
  Holidays,
  OccurrenceChange,
  OccurrenceChangeInput,
} from '../model/types';

// 서버 활동 API "쉬는 날과 회차 예외"(#262). 활동 본문(PUT /v1/activities/{id})과 따로 된 주소라 활동 고치기가 이 값들을 지우지 않는다.
// 보기는 공개(토큰을 붙여 부른다), 바꾸기는 운영자 또는 activity.edit

const HOLIDAYS_KEY = ['holidays'] as const;

/** 활동 하나를 바로 받는다(쿼리 밖: 나누기 · 보강 더하기 직전에 지금 서버 값으로 본문을 만든다) */
export const getActivity = (id: string) =>
  authorizedFetch<Activity>(`/v1/activities/${id}`);

/** 활동의 쉬는 날과 겹치는 반복이 아닌 일정 */
export function useHolidays(activityId: string) {
  return useQuery({
    queryKey: [...HOLIDAYS_KEY, activityId],
    queryFn: () =>
      authorizedFetch<Holidays>(`/v1/activities/${activityId}/holidays`),
  });
}

/** 쉬는 날 통째로 바꾸기(빠진 것은 지운다). 응답으로 쿼리를 바꿔 둔다 */
export function useUpdateHolidays(activityId: string) {
  const queryClient = useQueryClient();
  return async (holidays: HolidayInput[]) => {
    const result = await authorizedFetch<Holidays>(
      `/v1/activities/${activityId}/holidays`,
      { method: 'PUT', body: { holidays } },
    );
    queryClient.setQueryData([...HOLIDAYS_KEY, activityId], result);
    return result;
  };
}

/** 쉬는 날을 다시 받는다(일정을 바꾸면 겹치는 일정이 달라진다) */
export function useRefreshHolidays(activityId: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: [...HOLIDAYS_KEY, activityId] });
}

/** 공휴일 후보: 빼면 활동 기간(모르면 오늘부터 1년). 저장하지 않는다 */
export const getHolidayCandidates = (activityId: string) =>
  authorizedFetch<{ items: HolidayCandidate[] }>(
    `/v1/activities/${activityId}/holiday-candidates`,
  );

/** 회차 하나 고치기 · 취소("이 일정만"). 그 일정의 회차 예외 모두를 돌려준다 */
export const changeOccurrence = (
  scheduleId: string,
  input: OccurrenceChangeInput,
) =>
  authorizedFetch<{ exceptions: OccurrenceChange[] }>(
    `/v1/schedules/${scheduleId}/exceptions`,
    { method: 'PUT', body: input },
  );

/** 회차 예외 지우기(규칙대로 되돌리기) */
export const restoreOccurrence = (scheduleId: string, date: string) =>
  authorizedFetch<{ exceptions: OccurrenceChange[] }>(
    `/v1/schedules/${scheduleId}/exceptions?date=${date}`,
    { method: 'DELETE' },
  );

/** "이 일정부터": date(첫 회차 뒤의 회차)에서 반복을 둘로 나눈다. 새 일정은 같은 목록의 바로 다음 자리다 */
export const splitSchedule = (scheduleId: string, date: string) =>
  authorizedFetch<{ scheduleId: string; newScheduleId: string }>(
    `/v1/schedules/${scheduleId}/splits`,
    { method: 'POST', body: { date } },
  );

/** 보강 표시(true) · 떼기(false). 반복이 아닌 일정만(반복 일정은 400) */
export const setMakeup = (scheduleId: string, makeup: boolean) =>
  authorizedFetch<void>(`/v1/schedules/${scheduleId}/makeup`, {
    method: makeup ? 'PUT' : 'DELETE',
  });

/** 쉬는 날 · 회차 바꾸기의 오류 문장. 404는 그사이 일정이나 활동이 지워진 것이다 */
export function scheduleChangeErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.status === 404)
    return '일정이나 활동을 찾지 못했어요. 새로 고친 뒤 다시 시도해 주세요';
  return errorMessage(error, fallback);
}

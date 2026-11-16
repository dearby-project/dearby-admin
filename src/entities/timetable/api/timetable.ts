import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { Timetable, TimetableInput } from '../model/types';

// 서버 시간표 API(docs/api/timetable.md). 조회는 공개지만 토큰을 붙여 부른다(호스트 · 운영자에게만 접속 링크가 모두 실린다).
// 쓰기는 ADMIN 또는 그 활동의 activity.edit

const TIMETABLE_KEY = ['timetables'] as const;

/** 활동의 시간표("전체" 보기) */
export function useTimetable(activityId: string) {
  return useQuery({
    queryKey: [...TIMETABLE_KEY, activityId],
    queryFn: () =>
      authorizedFetch<Timetable>(`/v1/activities/${activityId}/timetable`),
  });
}

/** 시간표 통째로 바꾸기. 200과 바꾼 시간표 */
export const updateTimetable = (activityId: string, input: TimetableInput) =>
  authorizedFetch<Timetable>(`/v1/activities/${activityId}/timetable`, {
    method: 'PUT',
    body: input,
  });

/** 쓰기 뒤에 시간표 쿼리를 응답으로 바꿔 둔다(다시 받지 않아도 같다) */
export function useSetTimetable() {
  const queryClient = useQueryClient();
  return (timetable: Timetable) =>
    queryClient.setQueryData(
      [...TIMETABLE_KEY, timetable.activityId],
      timetable,
    );
}

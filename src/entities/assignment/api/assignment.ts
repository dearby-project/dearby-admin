import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type {
  Assignment,
  AssignmentInput,
  AssignmentList,
  ChapterInput,
  Chapters,
  SubmissionList,
} from '../model/types';

// 서버 챕터와 과제 API(docs/api/assignment.md). 챕터 보기는 공개(토큰을 붙여 부른다), 바꾸기는 운영자 또는 activity.edit.
// 과제 목록은 호스트(운영자 포함)면 모든 과제와 제출 수, 쓰기는 운영자 또는 assignment.manage, 제출 현황은 호스트만

const CHAPTERS_KEY = ['chapters'] as const;
const ASSIGNMENTS_KEY = ['assignments'] as const;
const SUBMISSIONS_KEY = ['assignment-submissions'] as const;

/** 활동의 챕터(순서대로)와 계산한 기간 */
export function useChapters(activityId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...CHAPTERS_KEY, activityId],
    queryFn: () =>
      authorizedFetch<Chapters>(`/v1/activities/${activityId}/chapters`),
  });
}

/** 챕터 통째로 바꾸기. 응답으로 쿼리를 바꿔 둔다 */
export function useUpdateChapters(activityId: string) {
  const queryClient = useQueryClient();
  return async (chapters: ChapterInput[]) => {
    const saved = await authorizedFetch<Chapters>(
      `/v1/activities/${activityId}/chapters`,
      { method: 'PUT', body: { chapters } },
    );
    queryClient.setQueryData([...CHAPTERS_KEY, activityId], saved);
    // 지운 챕터의 과제는 챕터 없이 남는다(과제의 chapterId가 바뀐다)
    void queryClient.invalidateQueries({
      queryKey: [...ASSIGNMENTS_KEY, activityId],
    });
    return saved;
  };
}

/** 과제 목록(마감 순, 같으면 만든 순). 운영자는 호스트라 host true와 counts를 받는다 */
export function useAssignments(activityId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...ASSIGNMENTS_KEY, activityId],
    queryFn: () =>
      authorizedFetch<AssignmentList>(
        `/v1/activities/${activityId}/assignments`,
      ),
  });
}

/** 과제 만들기. 201 과제(counts 없음). 대상 참가자에게 "새 과제" 알림이 간다 */
export const createAssignment = (activityId: string, input: AssignmentInput) =>
  authorizedFetch<Assignment>(`/v1/activities/${activityId}/assignments`, {
    method: 'POST',
    body: input,
  });

/** 과제 고치기(통째로 바꾸기). 마감이 바뀌면 대상 참가자에게 알림이 간다 */
export const updateAssignment = (
  assignmentId: string,
  input: AssignmentInput,
) =>
  authorizedFetch<Assignment>(`/v1/assignments/${assignmentId}`, {
    method: 'PUT',
    body: input,
  });

/** 과제 지우기(낸 것도 함께 지워진다). 204 */
export const deleteAssignment = (assignmentId: string) =>
  authorizedFetch<void>(`/v1/assignments/${assignmentId}`, {
    method: 'DELETE',
  });

/** 과제 쓰기 뒤에 그 활동의 과제 목록 · 챕터(속한 과제 · 기간) · 제출 현황을 다시 받는다 */
export function useRefreshAssignments(activityId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: [...ASSIGNMENTS_KEY, activityId],
      }),
      queryClient.invalidateQueries({
        queryKey: [...CHAPTERS_KEY, activityId],
      }),
      queryClient.invalidateQueries({ queryKey: SUBMISSIONS_KEY }),
    ]);
}

/** 과제 하나의 제출 현황: 대상인 확정된 참가자 모두(신청 순) */
export function useSubmissions(assignmentId: string) {
  return useQuery({
    queryKey: [...SUBMISSIONS_KEY, assignmentId],
    queryFn: () =>
      authorizedFetch<SubmissionList>(
        `/v1/assignments/${assignmentId}/submissions`,
      ),
  });
}

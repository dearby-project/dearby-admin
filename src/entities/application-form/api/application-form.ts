import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, errorMessage } from '@/shared/api';
import { authorizedFetch } from '@/entities/session';
import type { ApplicationForm, Question } from '../model/types';

// 서버 참가 기록 API "지원서 질문과 답변". 보기는 공개(토큰을 붙여 부른다), 바꾸기는 운영자 또는 activity.edit

const QUESTIONS_KEY = ['questions'] as const;

/** 활동의 지원서 질문(보낸 순서가 지원서의 순서) */
export function useApplicationForm(activityId: string, enabled = true) {
  return useQuery({
    queryKey: [...QUESTIONS_KEY, activityId],
    queryFn: () =>
      authorizedFetch<ApplicationForm>(
        `/v1/activities/${activityId}/questions`,
      ),
    enabled,
  });
}

/** 질문 통째로 바꾸기(빠진 질문은 지운다). 응답으로 쿼리를 바꿔 둔다 */
export function useUpdateApplicationForm(activityId: string) {
  const queryClient = useQueryClient();
  return async (questions: Question[]) => {
    const form = await authorizedFetch<ApplicationForm>(
      `/v1/activities/${activityId}/questions`,
      { method: 'PUT', body: { questions } },
    );
    queryClient.setQueryData([...QUESTIONS_KEY, activityId], form);
    return form;
  };
}

/** 잠긴 뒤 다른 운영자가 고쳤을 수 있는 오류(잠김 · 없는 id)면 질문을 다시 받는다 */
export function useRefreshApplicationForm(activityId: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: [...QUESTIONS_KEY, activityId] });
}

const MESSAGES: Record<string, string> = {
  QUESTIONS_LOCKED:
    '신청이 들어온 뒤에는 기존 질문을 지우거나 고칠 수 없어요. 순서 바꾸기와 새 질문만 돼요',
  NOT_APP_JOIN:
    '바깥 신청 링크 활동에는 질문을 둘 수 없어요. 참여 방식을 앱 참여로 바꿔 저장해 주세요',
};

export function questionsErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
  }
  return errorMessage(error, fallback);
}

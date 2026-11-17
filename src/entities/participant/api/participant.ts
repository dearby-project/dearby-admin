import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type {
  AnnouncementPreviewResult,
  AnnouncementSummary,
  Participant,
  ParticipantDetail,
  ParticipantPage,
  ResultNotice,
  SelectionMark,
  SelectionSettings,
} from '../model/types';

// 서버 참가 기록 API(docs/api/participation.md) "앱 참여 신청" · "호스트가 구분 정하기" · "선발 결과 발표".
// 모두 운영자이거나 그 활동의 participant.view · participant.decide · activity.edit가 있어야 한다

const PARTICIPANTS_KEY = ['participants'] as const;
const SELECTION_KEY = ['selection'] as const;

/**
 * 신청자 목록(신청 순, 쪽 없음: 정원이 10000까지라 한 번에 준다). 서버는 확인을 기다리는 참여 확인 요청을 기본으로 뺀다(선발 · 승인 대기와 섞지 않게, 서버 #296).
 * includeConfirmationRequests면 넣어 받는다(참가자 화면이 따로 가른다)
 */
export function useParticipants(
  activityId: string,
  enabled = true,
  includeConfirmationRequests = false,
) {
  return useQuery({
    enabled,
    queryKey: [
      ...PARTICIPANTS_KEY,
      activityId,
      'list',
      includeConfirmationRequests,
    ],
    queryFn: () =>
      authorizedFetch<ParticipantPage>(
        `/v1/activities/${activityId}/participants${includeConfirmationRequests ? '?includeConfirmationRequests=true' : ''}`,
      ),
  });
}

/** 신청자 한 사람과 지원서 답 */
export function useParticipant(activityId: string, userId: string) {
  return useQuery({
    queryKey: [...PARTICIPANTS_KEY, activityId, 'detail', userId],
    queryFn: () =>
      authorizedFetch<ParticipantDetail>(
        `/v1/activities/${activityId}/participants/${userId}`,
      ),
  });
}

/** 쓰기 뒤에 그 활동의 신청자 쿼리(목록 · 한 사람)를 모두 다시 받는다 */
export function useRefreshParticipants(activityId: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      queryKey: [...PARTICIPANTS_KEY, activityId],
    });
}

/**
 * 구분 정하기. 통째로 바꾸기라 보내지 않은 구분은 비워진다: 배정 구분만 바꿀 때도 받은 trackIds에서 고쳐 보낸다.
 * 200 {userId, trackIds}
 */
export const updateParticipantTracks = (
  activityId: string,
  userId: string,
  trackIds: string[],
) =>
  authorizedFetch<{ userId: string; trackIds: string[] }>(
    `/v1/activities/${activityId}/participants/${userId}/tracks`,
    { method: 'PUT', body: { trackIds } },
  );

/** 결과를 알리는 방식과 단계 */
export function useSelectionSettings(activityId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...SELECTION_KEY, activityId],
    queryFn: () =>
      authorizedFetch<SelectionSettings>(
        `/v1/activities/${activityId}/selection`,
      ),
  });
}

/** 방식 바꾸기. 응답으로 쿼리를 바꿔 둔다 */
export function useUpdateResultNotice(activityId: string) {
  const queryClient = useQueryClient();
  return async (resultNotice: ResultNotice) => {
    const settings = await authorizedFetch<SelectionSettings>(
      `/v1/activities/${activityId}/selection`,
      { method: 'PUT', body: { resultNotice } },
    );
    queryClient.setQueryData([...SELECTION_KEY, activityId], settings);
    return settings;
  };
}

/**
 * 표시(stageId는 단계를 적지 않은 활동이면 null). 바로 알림이면 표시가 곧 발표다.
 * 한 사람이라도 그 단계에 있지 않으면(409 NOT_AT_STAGE) 아무것도 바뀌지 않는다
 */
export const markSelection = (
  activityId: string,
  stageId: string | null,
  marks: SelectionMark[],
) =>
  authorizedFetch<ParticipantPage>(
    `/v1/activities/${activityId}/selection-marks`,
    { method: 'PUT', body: { stageId, marks } },
  );

/** 발표(그 단계에 해 둔 표시를 반영). trackIds를 비우면 모두. 정원을 넘으면 409 FULL이고 아무것도 발표하지 않는다 */
export const announceSelection = (
  activityId: string,
  stageId: string | null,
  trackIds: string[],
) =>
  authorizedFetch<AnnouncementSummary>(
    `/v1/activities/${activityId}/selection-announcements`,
    {
      method: 'POST',
      body: { stageId, ...(trackIds.length > 0 && { trackIds }) },
    },
  );

/**
 * 발표 미리 보기(서버 #259): 그 단계 · 대상의 표시를 지금 발표하면 바뀔 수. 발표와 같은 함수로 센다.
 * 신청자 쿼리 키 아래라 표시 · 발표 뒤 useRefreshParticipants가 함께 다시 받는다.
 * 주소가 없는 옛 서버(404)나 실패면 화면이 직접 센 값으로 되돌아간다(쓰는 쪽)
 */
export function useAnnouncementPreview(
  activityId: string,
  stageId: string | null,
  trackIds: string[],
  enabled: boolean,
) {
  const query = new URLSearchParams();
  if (stageId) query.set('stageId', stageId);
  if (trackIds.length > 0) query.set('trackIds', trackIds.join(','));
  const search = query.toString();
  return useQuery({
    enabled,
    queryKey: [...PARTICIPANTS_KEY, activityId, 'preview', stageId, trackIds],
    queryFn: () =>
      authorizedFetch<AnnouncementPreviewResult>(
        `/v1/activities/${activityId}/selection-announcement-preview${search ? `?${search}` : ''}`,
      ),
    // 옛 서버의 404를 되풀이하지 않는다(화면이 센 값으로 바로 보인다)
    retry: false,
  });
}

/** 수료 표시(true) · 지우기(false). 확정된 사람만(409 NOT_CONFIRMED), 활동 기간이 시작한 뒤만(409 PROGRAM_NOT_STARTED). 200 신청자 */
export const setCompletion = (
  activityId: string,
  userId: string,
  completed: boolean,
) =>
  authorizedFetch<Participant>(
    `/v1/activities/${activityId}/participants/${userId}/completion`,
    { method: completed ? 'PUT' : 'DELETE' },
  );

/** 한꺼번에 수료 표시. userIds를 비우면 확정된 참가자 전원(본문에서 뺀다). 200 바꾼 사람들 */
export const completeAll = (activityId: string, userIds: string[] = []) =>
  authorizedFetch<ParticipantPage>(`/v1/activities/${activityId}/completions`, {
    method: 'POST',
    body: userIds.length > 0 ? { userIds } : {},
  });

/**
 * 참여 확인 요청 확인 · 거절(`PUT /v1/activities/{id}/confirmation-requests/{userId} {status, completed}`, 서버 "지난 활동 추가"): 확인하면 확정된 참가자가 되고
 * completed(빼면 요청한 수료 그대로)가 true이고 이벤트가 아니면 호스트 수료 표시가 붙는다. 거절하면 수료 표시를 지운다. 확인 ↔ 거절은 오갈 수 있다.
 * 참여 확인 요청은 이 주소로만 결정한다(기존 승인 · 거절 · 팀 단위 결정은 409 USE_CONFIRMATION_REQUEST). 200 신청자
 */
export const decideConfirmation = (
  activityId: string,
  userId: string,
  status: 'APPROVED' | 'REJECTED',
  completed?: boolean,
) =>
  authorizedFetch<Participant>(
    `/v1/activities/${activityId}/confirmation-requests/${userId}`,
    {
      method: 'PUT',
      body: { status, ...(completed !== undefined && { completed }) },
    },
  );

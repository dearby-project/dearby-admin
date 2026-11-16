import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { ParticipantPage } from '@/entities/participant';
import type {
  HostTeamInput,
  Team,
  TeamPage,
  TeamSettings,
  TeamSettingsInput,
} from '../model/types';

// 서버 팀 API(docs/api/team.md) 가운데 호스트(운영자)가 쓰는 것: 팀 설정, 팀 목록, 팀 단위 승인, 호스트가 팀 나누기.
// 쓰기는 운영자 또는 그 활동의 activity.edit(설정) · participant.decide(그 밖)

const SETTINGS_KEY = ['team-settings'] as const;
const TEAMS_KEY = ['teams'] as const;

/** 팀 설정. 활동 본문(PUT /v1/activities/{id})에 없는 따로 된 주소다 */
export function useTeamSettings(activityId: string) {
  return useQuery({
    queryKey: [...SETTINGS_KEY, activityId],
    queryFn: () =>
      authorizedFetch<TeamSettings>(
        `/v1/activities/${activityId}/team-settings`,
      ),
  });
}

/** 팀 설정 통째로 바꾸기. 응답으로 쿼리를 바꿔 두고, 인원 범위가 바뀌면 팀의 sizeWarning도 바뀌어 팀 목록을 다시 받는다 */
export function useUpdateTeamSettings(activityId: string) {
  const queryClient = useQueryClient();
  return async (input: TeamSettingsInput) => {
    const settings = await authorizedFetch<TeamSettings>(
      `/v1/activities/${activityId}/team-settings`,
      { method: 'PUT', body: input },
    );
    queryClient.setQueryData([...SETTINGS_KEY, activityId], settings);
    void queryClient.invalidateQueries({
      queryKey: [...TEAMS_KEY, activityId],
    });
    return settings;
  };
}

/** 활동의 팀 목록(호스트는 모든 팀) */
export function useActivityTeams(activityId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...TEAMS_KEY, activityId],
    queryFn: () =>
      authorizedFetch<TeamPage>(`/v1/activities/${activityId}/teams`),
  });
}

/** 팀 쓰기 뒤에 그 활동의 팀 목록을 다시 받는다 */
export function useRefreshTeams(activityId: string) {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: [...TEAMS_KEY, activityId] });
}

/**
 * 팀 단위 승인 · 거절: 그 팀으로 낸 신청이 모두 바뀐다. 정원(사람 수)을 넘으면 409 FULL · TRACK_FULL로 아무것도 바뀌지 않는다.
 * 지원하지 않은 팀은 409 TEAM_NOT_APPLIED. 200 바뀐 신청자들
 */
export const decideTeam = (teamId: string, status: 'APPROVED' | 'REJECTED') =>
  authorizedFetch<ParticipantPage>(`/v1/teams/${teamId}/approval`, {
    method: 'PUT',
    body: { status },
  });

/** 호스트가 팀 만들기: 팀원은 확정된 참가자(409 NOT_PARTICIPANT), 다른 팀에 있었으면 옮겨진다. 201 팀 */
export const createHostTeam = (activityId: string, input: HostTeamInput) =>
  authorizedFetch<Team>(`/v1/activities/${activityId}/host-teams`, {
    method: 'POST',
    body: input,
  });

/** 호스트가 사람을 팀에 넣기 · 옮기기(다른 팀에 있었으면 빠진다). 200 팀 */
export const assignTeamMember = (teamId: string, userId: string) =>
  authorizedFetch<Team>(`/v1/teams/${teamId}/members/${userId}`, {
    method: 'PUT',
  });

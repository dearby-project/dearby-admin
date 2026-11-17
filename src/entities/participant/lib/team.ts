import type { Participant } from '../model/types';

/**
 * 신청자 목록에서 이 사람을 묶을 팀(서버 팀 API "신청자 목록의 팀"): 확정된 참가자는 지금 든 팀(currentTeamId: 지원한 팀 ·
 * 활동 안에서 꾸린 팀 · 호스트가 나눈 팀), 선발 중(대기)이거나 거절된 신청은 팀으로 지원한 묶음(teamId).
 * currentTeamId를 싣지 않는 서버(#281 전)면 teamId로 묶는다. 없으면 null(개인 줄)
 */
export function groupTeamId(participant: Participant) {
  if (
    participant.approvalStatus === 'APPROVED' &&
    participant.currentTeamId !== undefined
  )
    return participant.currentTeamId;
  return participant.teamId ?? null;
}

import { ApiError, errorMessage } from '@/shared/api';
import type {
  TeamApplyMode,
  TeamOrigin,
  TeamSizeWarning,
} from '../model/types';

export const TEAM_APPLY_MODES = ['INDIVIDUAL', 'TEAM', 'EITHER'] as const;

export const TEAM_APPLY_MODE_LABELS: Record<TeamApplyMode, string> = {
  INDIVIDUAL: '개인',
  TEAM: '팀으로만',
  EITHER: '개인 또는 팀',
};

export const TEAM_ORIGIN_LABELS: Record<TeamOrigin, string> = {
  PRE_APPLY: '팀으로 지원',
  IN_ACTIVITY: '활동 안에서 꾸림',
  HOST: '호스트가 나눔',
};

/** 인원 범위 밖 경고. min · max는 팀의 인원 범위 */
export function sizeWarningText(
  warning: TeamSizeWarning | null,
  min: number | null,
  max: number | null,
) {
  if (warning === 'BELOW_MIN')
    return min !== null ? `최소 ${min}명보다 적어요` : '최소 인원보다 적어요';
  if (warning === 'ABOVE_MAX')
    return max !== null ? `최대 ${max}명보다 많아요` : '최대 인원보다 많아요';
  return null;
}

/** 인원 범위 "2~4명". 없으면 null */
export const sizeRangeText = (min: number | null, max: number | null) =>
  min !== null && max !== null ? `${min}~${max}명` : null;

// 서버 팀 API의 오류 가운데 운영자 화면이 만나는 것
const MESSAGES: Record<string, string> = {
  NOT_APP_JOIN:
    '앱에서 신청받는 활동만 팀을 받거나 활동 안 팀 꾸리기를 켤 수 있어요. 참여 방식을 확인해 주세요',
  NOT_PARTICIPANT:
    '확정된 참가자만 팀에 넣을 수 있어요. 목록을 다시 불러왔어요',
  TEAM_NOT_APPLIED: '팀으로 지원하지 않은 팀이에요. 목록을 다시 불러왔어요',
  TEAM_NOT_FOUND:
    '팀을 찾지 못했어요(그사이 해체됐을 수 있어요). 목록을 다시 불러왔어요',
  FULL: '승인하면 활동 정원을 넘어 아무것도 바꾸지 않았어요. 정원은 사람 수로 세요',
};

/** 팀 쓰기의 오류 문장. 409 TRACK_FULL은 본문의 trackName으로 어느 트랙인지 알린다 */
export function teamErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.code === 'TRACK_FULL') {
      const name = error.extra.trackName;
      return typeof name === 'string'
        ? `승인하면 ${name} 트랙의 정원을 넘어 아무것도 바꾸지 않았어요`
        : '승인하면 트랙 정원을 넘어 아무것도 바꾸지 않았어요';
    }
    const message = error.code && MESSAGES[error.code];
    if (message) return message;
  }
  return errorMessage(error, fallback);
}

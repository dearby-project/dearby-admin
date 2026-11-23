import type {
  CandidateStatus,
  DiscoveryRun,
  DiscoveryStatus,
} from '../model/discovery';
import { duration } from './format';

export const DISCOVERY_STATUS_LABELS: Record<DiscoveryStatus, string> = {
  NOT_SEARCHED: '아직 안 찾음',
  QUEUED: '찾기 대기',
  RUNNING: '찾는 중',
  FOUND: '후보 있음',
  NONE: '찾아 봤지만 없음',
  FAILED: '실패',
};

/** 거르기 순서 */
export const DISCOVERY_STATUSES: readonly DiscoveryStatus[] = [
  'NOT_SEARCHED',
  'QUEUED',
  'RUNNING',
  'FOUND',
  'NONE',
  'FAILED',
];

export const CANDIDATE_STATUS_LABELS: Record<CandidateStatus, string> = {
  PENDING: '확인 대기',
  APPROVED: '시리즈로 만듦',
  DISMISSED: '버림',
  LINKED: '이미 있는 시리즈',
};

export const CANDIDATE_STATUSES: readonly CandidateStatus[] = [
  'PENDING',
  'APPROVED',
  'DISMISSED',
  'LINKED',
];

export const DISCOVERY_TRIGGER_LABELS = {
  AUTO: '자동',
  MANUAL: '다시 찾기',
} as const;

/** 찾기 상태를 안내 한 줄로(화면 읽기에 알리는 글) */
export function discoveryStatusNote(
  status: DiscoveryStatus,
  excluded: boolean,
) {
  switch (status) {
    case 'QUEUED':
      return '찾기를 기다리고 있어요. 배치가 15초 안에 가져가요';
    case 'RUNNING':
      return '지금 찾는 중이에요. 몇 초마다 상태를 다시 확인해요';
    case 'FOUND':
      return '찾기를 끝냈어요. 후보를 확인해 주세요';
    case 'NONE':
      return excluded
        ? '찾기를 끝냈어요. 찾은 것이 없어 다음 찾기에서 제외했어요'
        : '찾기를 끝냈어요. 찾은 것이 없어요(제외는 풀려 있어요)';
    case 'FAILED':
      return '찾기가 실패했어요. 까닭을 보고 다시 찾아 주세요';
    default:
      return '아직 찾지 않았어요';
  }
}

/** 실행 한 번의 측정을 "차례 8 · 페이지 2쪽 · 비용 환산 US$0.0410 · 24초"로 */
export function discoveryRunSummary(run: DiscoveryRun) {
  const stats = run.stats;
  const parts: string[] = [];
  if (typeof stats?.turns === 'number')
    parts.push(`차례 ${stats.turns}${stats.maxTurnsHit ? '(한도)' : ''}`);
  if (typeof stats?.pages === 'number') parts.push(`페이지 ${stats.pages}쪽`);
  if (typeof stats?.costUsd === 'number')
    parts.push(`비용 환산 US$${stats.costUsd.toFixed(4)}`);
  if (typeof stats?.durationMs === 'number')
    parts.push(duration(stats.durationMs));
  return parts.join(' · ');
}

/** stopReason에서 수집기가 적은 부분("finish: " 뒤)만. 없으면 null */
export function discoveryStopReason(run: DiscoveryRun) {
  const reason = run.stats?.stopReason;
  if (typeof reason !== 'string' || reason.trim() === '') return null;
  return reason.replace(/^finish:\s*/, '');
}

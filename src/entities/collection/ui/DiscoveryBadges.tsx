import { Badge } from '@dearby/design-system';
import {
  CANDIDATE_STATUS_LABELS,
  DISCOVERY_STATUS_LABELS,
} from '../lib/discovery';
import type { CandidateStatus, DiscoveryStatus } from '../model/discovery';

/**
 * 찾기 상태 배지. 색만으로 가르지 않도록 글자가 상태를 말하고, 실패는 "!"를 덧붙인다.
 * 서버가 준 화면 문구(statusLabel)가 있으면 그것을 쓴다
 */
export function DiscoveryStatusBadge({
  status,
  label,
}: {
  status: DiscoveryStatus;
  label?: string;
}) {
  return (
    <Badge
      variant={
        status === 'FAILED'
          ? 'destructive'
          : status === 'FOUND'
            ? 'mint'
            : 'outline'
      }
    >
      {status === 'FAILED' && <span aria-hidden>! </span>}
      {label ?? DISCOVERY_STATUS_LABELS[status]}
    </Badge>
  );
}

/** 후보 상태 배지: 운영자가 할 일이 있는 확인 대기만 눈에 띄게 */
export function CandidateStatusBadge({ status }: { status: CandidateStatus }) {
  return (
    <Badge variant={status === 'PENDING' ? 'mint' : 'outline'}>
      {CANDIDATE_STATUS_LABELS[status]}
    </Badge>
  );
}

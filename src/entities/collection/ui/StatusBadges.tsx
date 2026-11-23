import { Badge } from '@dearby/design-system';
import {
  INSTRUCTION_STATUS_LABELS,
  ITEM_STATUS_LABELS,
  OPTIMIZATION_STATUS_LABELS,
  RUN_STATUS_LABELS,
} from '../lib/labels';
import type {
  InstructionStatus,
  ItemStatus,
  OptimizationStatus,
  RunStatus,
} from '../model/types';

/** 수집 결과 상태 배지: 운영자가 할 일이 있는 확인 대기만 눈에 띄게 */
export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  return (
    <Badge variant={status === 'PENDING' ? 'mint' : 'outline'}>
      {ITEM_STATUS_LABELS[status]}
    </Badge>
  );
}

export function RunStatusBadge({ status }: { status: RunStatus }) {
  return (
    <Badge
      variant={
        status === 'FAILED'
          ? 'destructive'
          : status === 'SUCCEEDED'
            ? 'mint'
            : 'outline'
      }
    >
      {RUN_STATUS_LABELS[status]}
    </Badge>
  );
}

export function InstructionStatusBadge({
  status,
}: {
  status: InstructionStatus;
}) {
  return (
    <Badge
      variant={
        status === 'ACTIVE'
          ? 'mint'
          : status === 'CANDIDATE'
            ? 'default'
            : 'outline'
      }
    >
      {INSTRUCTION_STATUS_LABELS[status]}
    </Badge>
  );
}

export function OptimizationStatusBadge({
  status,
}: {
  status: OptimizationStatus;
}) {
  return (
    <Badge
      variant={
        status === 'FAILED'
          ? 'destructive'
          : status === 'CANDIDATE'
            ? 'mint'
            : 'outline'
      }
    >
      {OPTIMIZATION_STATUS_LABELS[status]}
    </Badge>
  );
}

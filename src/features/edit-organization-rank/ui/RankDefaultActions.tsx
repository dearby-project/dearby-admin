import type { ReactNode } from 'react';
import {
  clearRankDefault,
  RANK_DEFAULT_KIND_LABEL,
  setRankDefault,
  type RankDefaultKind,
} from '@/entities/organization-rank';
import { RankConfirm } from './RankConfirm';
import { RankSheet } from './RankSheet';

/** 종류 기본값 정하기 · 바꾸기. current는 지금 기본값 노드(비었으면 null) */
export function RankDefaultSheet({
  kind,
  current,
  trigger,
}: {
  kind: RankDefaultKind;
  current: string | null;
  trigger: ReactNode;
}) {
  const label = RANK_DEFAULT_KIND_LABEL[kind];
  return (
    <RankSheet
      title={`${label} 기본 직급 ${current ? '바꾸기' : '정하기'}`}
      current={current}
      save={(rankId) => setRankDefault(kind, rankId)}
      done={`${label} 기본 직급을 정했어요`}
      trigger={trigger}
    />
  );
}

/**
 * 종류 기본값 비우기. 비워도 직급 분류는 그대로이고 다시 정할 수 있다.
 * 따로 직급을 붙이지 않은 그 종류의 조직은 고를 직급이 없어진다
 */
export function ClearRankDefault({
  kind,
  trigger,
}: {
  kind: RankDefaultKind;
  trigger: ReactNode;
}) {
  const label = RANK_DEFAULT_KIND_LABEL[kind];
  return (
    <RankConfirm
      title={`${label} 기본 직급 비우기`}
      message={`따로 직급을 붙이지 않은 ${label} 조직은\n고를 직급이 없어져요`}
      action="비우기"
      run={() => clearRankDefault(kind)}
      done={`${label} 기본 직급을 비웠어요`}
      failed="비우지 못했어요. 다시 시도해 주세요"
      trigger={trigger}
    />
  );
}

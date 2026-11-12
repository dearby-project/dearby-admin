import type { ReactNode } from 'react';
import { attachRank, detachRank } from '@/entities/organization-rank';
import { RankConfirm } from './RankConfirm';
import { RankSheet } from './RankSheet';

// 직급을 붙이거나 떼는 조직. 이름은 제목에 쓴다
type Target = { id: string; name: string };

/** 조직에 직급 붙이기 · 바꾸기. current는 이 조직에 붙인 노드(붙인 것이 없으면 null) */
export function AttachRankSheet({
  organization,
  current,
  trigger,
}: {
  organization: Target;
  current: string | null;
  trigger: ReactNode;
}) {
  return (
    <RankSheet
      title={`${organization.name} 직급 ${current ? '바꾸기' : '붙이기'}`}
      current={current}
      save={(rankId) => attachRank(organization.id, rankId)}
      done="직급을 붙였어요"
      trigger={trigger}
    />
  );
}

/**
 * 조직에 붙인 직급 떼기. 뗀 뒤로는 상위 조직의 직급이나 종류 기본값을 쓴다.
 * 이 조직 아래에서 이 직급을 물려받던 조직도 함께 바뀐다
 */
export function DetachRank({
  organization,
  trigger,
}: {
  organization: Target;
  trigger: ReactNode;
}) {
  return (
    <RankConfirm
      title="붙인 직급 떼기"
      message={`${organization.name}\n상위 조직의 직급이나 종류 기본값을 쓰게 돼요`}
      action="떼기"
      run={() => detachRank(organization.id)}
      done="직급을 뗐어요"
      failed="떼지 못했어요. 다시 시도해 주세요"
      trigger={trigger}
    />
  );
}

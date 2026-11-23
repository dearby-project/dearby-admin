import { useState } from 'react';
import {
  useInstructionHistory,
  useOptimizations,
  type InstructionScope,
} from '@/entities/collection';
import { useUrlParams } from '@/shared/lib';

/**
 * 지침 화면 흐름. 범위(공통 · 시리즈)와 시리즈는 주소 쿼리(scope · programId)에 두어 시리즈 상세의 링크가 같은 화면을 연다.
 * 후보 비교로 펼친 최적화(compareId)는 화면 상태다
 */
export function useInstructionsPage() {
  const { params, update } = useUrlParams();
  const [compareId, setCompareId] = useState<string | null>(null);
  const scope: InstructionScope =
    params.get('scope') === 'PROGRAM' ? 'PROGRAM' : 'COMMON';
  const programId = scope === 'PROGRAM' ? (params.get('programId') ?? '') : '';
  const ready = scope === 'COMMON' || programId !== '';
  const history = useInstructionHistory(scope, programId || null);
  const optimizations = useOptimizations(
    scope === 'PROGRAM' ? programId : null,
    ready,
  );
  return {
    scope,
    programId,
    ready,
    history,
    optimizations,
    compareId,
    setCompareId,
    setScope: (next: InstructionScope) => {
      update({ scope: next === 'COMMON' ? null : next });
      setCompareId(null);
    },
    setProgramId: (next: string) => {
      update({ programId: next || null });
      setCompareId(null);
    },
  };
}

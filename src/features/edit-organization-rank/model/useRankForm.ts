import { useState } from 'react';
import { flattenTree, useCategoryTree } from '@/entities/category';
import { errorMessage } from '@/shared/api';
import { rankLinkErrorMessage } from './errors';
import { useRankChange } from './useRankChange';

/**
 * 직급 노드 하나를 고르는 시트의 흐름: 직급 나무는 시트가 열릴 때 받고(이미 받은 것이 있으면 그대로),
 * 고른 것이 지금 값과 같으면 적용하지 못한다. current는 지금 붙은 노드(없으면 null)
 */
export function useRankForm({
  current,
  save,
  done,
  onDone,
}: {
  current: string | null;
  save: (rankId: string) => Promise<unknown>;
  done: string;
  onDone: () => void;
}) {
  const tree = useCategoryTree('rank');
  const [selected, setSelected] = useState(current);
  const change = useRankChange(save, done, onDone);
  return {
    rows: tree.data && flattenTree(tree.data),
    pending: tree.isPending,
    loadError: tree.isError
      ? errorMessage(tree.error, '직급을 불러오지 못했어요')
      : null,
    retry: () => void tree.refetch(),
    selected,
    select: setSelected,
    saving: change.isPending,
    canSubmit: selected !== null && selected !== current && !change.isPending,
    submit: () => {
      if (selected !== null && selected !== current) change.mutate(selected);
    },
    error: change.isError
      ? rankLinkErrorMessage(
          change.error,
          '적용하지 못했어요. 다시 시도해 주세요',
        )
      : null,
  };
}

export type RankForm = ReturnType<typeof useRankForm>;

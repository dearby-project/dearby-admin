import { usePathname, useSearchParams } from 'next/navigation';
import {
  CATEGORY_KIND_LABEL,
  flattenTree,
  useCategoryTree,
  type CategoryKind,
} from '@/entities/category';
import {
  rankOverviewRows,
  useRankOverview,
} from '@/entities/organization-rank';
import { errorMessage } from '@/shared/api';
import { kindOf, withKind } from './query';

/**
 * 분류 화면 흐름. 탭(직무 · 직급)은 주소 쿼리 `kind`에 두어 새로 고침 · 뒤로 가기에 남긴다(model/query.ts).
 * 주소는 `history`로 바꾸면 Next가 useSearchParams와 맞춘다(서버를 다시 부르지 않는다).
 * 탭을 바꾸는 것은 이동이라 되돌아갈 수 있게 쌓고, 지금 탭을 다시 누르면 아무것도 하지 않는다.
 * 종류마다 나무를 따로 받아 캐시한다(entities/category의 categoryTreeKey).
 * 직급 탭에서만 조직 종류 기본값 · 직급을 붙인 조직(개요)을 받는다(entities/organization-rank)
 */
export function useCategoriesPage() {
  const pathname = usePathname();
  const kind = kindOf(useSearchParams());
  const tree = useCategoryTree(kind);
  const overview = useRankOverview(kind === 'rank');
  const rows = tree.data && flattenTree(tree.data);
  const rankRows = overview.data && rankOverviewRows(overview.data, rows);

  return {
    kind,
    // 주소는 렌더 때의 params가 아니라 지금 주소(window.location)에서 바꾼다: 빠르게 잇달아 누르면 앞 변경이 아직 params에 오지 않아 덮어쓰기 때문이다
    selectKind: (next: CategoryKind) => {
      if (next === kind) return;
      const query = withKind(
        new URLSearchParams(window.location.search),
        next,
      ).toString();
      window.history.pushState(
        null,
        '',
        query ? `${pathname}?${query}` : pathname,
      );
    },
    rows,
    loading: tree.isPending,
    error: tree.isError
      ? errorMessage(
          tree.error,
          `${CATEGORY_KIND_LABEL[kind]} 분류를 불러오지 못했어요`,
        )
      : null,
    retry: () => void tree.refetch(),
    ranks:
      kind === 'rank'
        ? {
            // 직급 이름은 나무에서 찾아 쓰므로 나무도 받은 뒤에 그린다
            loading: overview.isPending || tree.isPending,
            error: overview.isError
              ? errorMessage(
                  overview.error,
                  '조직 종류 기본값을 불러오지 못했어요',
                )
              : null,
            onRetry: () => void overview.refetch(),
            overview: overview.data,
            defaults: rankRows?.defaults ?? [],
            attachments: rankRows?.attachments ?? [],
          }
        : undefined,
  };
}

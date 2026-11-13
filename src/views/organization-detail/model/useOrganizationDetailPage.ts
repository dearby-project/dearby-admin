import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  categoryPath,
  flattenTree,
  useCategoryTree,
} from '@/entities/category';
import {
  useOrganization,
  useOrganizationChildren,
} from '@/entities/organization';
import { useOrganizationRank } from '@/entities/organization-rank';
import { errorMessage } from '@/shared/api';

const CHILDREN_SIZE = 20;

/**
 * 조직 상세 화면 흐름: 조직 하나, 하위 조직 쪽 넘김, 지운 · 합친 뒤 목록으로 돌아가기, 지금 쓰는 직급.
 * 쓸 직급의 뿌리 노드는 어느 깊이일 수도 있어 위쪽 분류까지의 경로를 보이려고 직급 나무도 함께 받는다
 */
export function useOrganizationDetailPage(id: string) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const organization = useOrganization(id);
  // 미확인 조직에는 하위 조직이 없고 하위 목록은 404다
  const verified = organization.data?.verified === true;
  const children = useOrganizationChildren(id, page, CHILDREN_SIZE, verified);
  const total = children.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / CHILDREN_SIZE));
  const shown = Math.min(page, pages - 1);
  if (children.data && shown !== page) setPage(shown);
  const rank = useOrganizationRank(id, organization.data !== undefined);
  const rankTree = useCategoryTree('rank');
  const root = rank.data?.rankCategory;
  return {
    rank: {
      data: rank.data,
      path: root
        ? categoryPath(
            rankTree.data && flattenTree(rankTree.data),
            root.id,
            root.names.ko,
          )
        : null,
      loading: rank.isPending || rankTree.isPending,
      error: rank.isError
        ? errorMessage(rank.error, '직급을 불러오지 못했어요')
        : null,
      onRetry: () => void rank.refetch(),
    },
    organization,
    children,
    total,
    pages,
    page: shown,
    setPage,
    toList: () => router.replace('/organizations'),
  };
}

import { useQuery } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { CategoryInput, CategoryKind, CategoryNode } from '../model/types';

// 서버 직무 · 직급 분류 API(docs/api/job-category.md · rank-category.md). 경로만 다르고 모양이 같다. 쓰기는 ADMIN만 된다

const basePath = (kind: CategoryKind): `/v1/${CategoryKind}-categories` =>
  `/v1/${kind}-categories`;

/** 종류마다 나무를 따로 캐시한다. 쓰고 나면 그 종류의 나무만 다시 받는다 */
export const categoryTreeKey = (kind: CategoryKind) =>
  ['categories', kind] as const;

/** 나무 전체(GET). 짧은 목록이라 쪽 나누기가 없다 */
export function useCategoryTree(kind: CategoryKind) {
  return useQuery({
    queryKey: categoryTreeKey(kind),
    queryFn: async () =>
      (await authorizedFetch<{ items: CategoryNode[] }>(basePath(kind))).items,
  });
}

export const createCategory = (kind: CategoryKind, input: CategoryInput) =>
  authorizedFetch<unknown>(basePath(kind), { method: 'POST', body: input });

/** 전체 바꾸기(부모 · 이름 · 순서 · 별칭) */
export const updateCategory = (
  kind: CategoryKind,
  id: string,
  input: CategoryInput,
) =>
  authorizedFetch<unknown>(`${basePath(kind)}/${id}`, {
    method: 'PUT',
    body: input,
  });

export const deleteCategory = (kind: CategoryKind, id: string) =>
  authorizedFetch<void>(`${basePath(kind)}/${id}`, { method: 'DELETE' });

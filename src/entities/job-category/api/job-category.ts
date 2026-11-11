import { useQuery } from '@tanstack/react-query';
import { authorizedFetch } from '@/entities/session';
import type { JobCategoryInput, JobCategoryNode } from '../model/types';

// 서버 직무 분류 API(docs/api/job-category.md). 쓰기는 ADMIN만 된다

export const JOB_CATEGORY_TREE_KEY = ['job-categories'] as const;

/** 나무 전체(GET /v1/job-categories). 짧은 목록이라 쪽 나누기가 없다 */
export function useJobCategoryTree() {
  return useQuery({
    queryKey: JOB_CATEGORY_TREE_KEY,
    queryFn: async () =>
      (
        await authorizedFetch<{ items: JobCategoryNode[] }>(
          '/v1/job-categories',
        )
      ).items,
  });
}

export const createJobCategory = (input: JobCategoryInput) =>
  authorizedFetch<unknown>('/v1/job-categories', {
    method: 'POST',
    body: input,
  });

/** 전체 바꾸기(부모 · 이름 · 순서) */
export const updateJobCategory = (id: string, input: JobCategoryInput) =>
  authorizedFetch<unknown>(`/v1/job-categories/${id}`, {
    method: 'PUT',
    body: input,
  });

export const deleteJobCategory = (id: string) =>
  authorizedFetch<void>(`/v1/job-categories/${id}`, { method: 'DELETE' });

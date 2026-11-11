import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useOrganization,
  useOrganizationChildren,
} from '@/entities/organization';

const CHILDREN_SIZE = 20;

/** 조직 상세 화면 흐름: 조직 하나, 하위 조직 쪽 넘김, 지운 · 합친 뒤 목록으로 돌아가기 */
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
  return {
    organization,
    children,
    total,
    pages,
    page: shown,
    setPage,
    toList: () => router.replace('/organizations'),
  };
}

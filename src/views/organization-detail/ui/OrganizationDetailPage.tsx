'use client';

import { errorMessage } from '@/shared/api';
import { useOrganizationDetailPage } from '../model/useOrganizationDetailPage';
import { OrganizationDetailView } from './OrganizationDetailView';

/** 조직 상세(/organizations/{id}): 상위 조직 경로, 항목, 하위 조직. 미확인 조직이면 확인하기 · 합치기도 둔다 */
export function OrganizationDetailPage({ id }: { id: string }) {
  const model = useOrganizationDetailPage(id);
  const { organization, children } = model;
  return (
    <OrganizationDetailView
      organization={organization.data}
      error={
        organization.isError
          ? errorMessage(organization.error, '조직을 불러오지 못했어요')
          : null
      }
      onRetry={() => void organization.refetch()}
      subs={children.data}
      childrenError={
        children.isError
          ? errorMessage(children.error, '하위 조직을 불러오지 못했어요')
          : null
      }
      onChildrenRetry={() => void children.refetch()}
      rank={model.rank}
      childrenLoading={children.isPending || children.isPlaceholderData}
      total={model.total}
      page={model.page}
      pages={model.pages}
      onPage={model.setPage}
      onGone={model.toList}
    />
  );
}

'use client';

import { errorMessage } from '@/shared/api';
import { useOrganizationsPage } from '../model/useOrganizationsPage';
import { OrganizationsView } from './OrganizationsView';

/** 조직 목록(/organizations): 확인된 조직을 이름 순 50개씩(이름 검색은 서버). 줄을 누르면 상세, 화면 머리에 만들기와 미확인 조직 링크 */
export function OrganizationsPage() {
  const model = useOrganizationsPage();
  const { list } = model;
  return (
    <OrganizationsView
      data={list.data}
      loading={list.isPending || list.isPlaceholderData}
      error={
        list.isError
          ? errorMessage(list.error, '조직을 불러오지 못했어요')
          : null
      }
      onRetry={() => void list.refetch()}
      total={model.total}
      page={model.page}
      pages={model.pages}
      onPage={model.setPage}
      filter={model.filter}
      onFilter={model.setFilter}
      searching={model.searching}
    />
  );
}

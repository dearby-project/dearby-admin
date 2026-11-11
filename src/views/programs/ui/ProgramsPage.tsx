'use client';

import { errorMessage } from '@/shared/api';
import { useProgramsPage } from '../model/useProgramsPage';
import { ProgramsView } from './ProgramsView';

/** 프로그램 목록(/programs): 숨긴 · 링크 전용까지 모두 이름 순 50개씩, 이름 검색 · 여는 쪽 거르기. 줄을 누르면 상세, 화면 머리에 만들기 */
export function ProgramsPage() {
  const model = useProgramsPage();
  const { list } = model;
  return (
    <ProgramsView
      data={list.data}
      loading={list.isPending || list.isPlaceholderData}
      error={
        list.isError
          ? errorMessage(list.error, '프로그램을 불러오지 못했어요')
          : null
      }
      onRetry={() => void list.refetch()}
      total={model.total}
      page={model.page}
      pages={model.pages}
      onPage={model.setPage}
      search={model.search}
      onSearch={model.setSearch}
      searching={model.searching}
      host={model.host}
      onHost={model.setHost}
      onCreated={model.toDetail}
    />
  );
}

'use client';

import { errorMessage } from '@/shared/api';
import { useActivitiesPage } from '../model/useActivitiesPage';
import { ActivitiesView } from './ActivitiesView';

/** 활동 목록(/activities): 모든 프로그램의 활동을 서버 묶음 순서로 50개씩, 이름 검색 · 모집 상태 · 여는 쪽 · 프로그램 거르기. 줄을 누르면 편집 화면 */
export function ActivitiesPage() {
  const model = useActivitiesPage();
  const { list, picker } = model;
  return (
    <ActivitiesView
      items={list.data?.items}
      loading={list.isPending || list.isPlaceholderData}
      error={
        model.programGone
          ? '거르던 프로그램이 지워졌어요. 거르기를 풀어 주세요'
          : list.isError
            ? errorMessage(list.error, '활동을 불러오지 못했어요')
            : null
      }
      onRetry={() => void list.refetch()}
      total={model.total}
      page={model.page}
      pages={model.pages}
      onPage={model.setPage}
      search={model.search}
      onSearch={model.setSearch}
      filtering={model.filtering}
      status={model.status}
      onStatus={model.setStatus}
      host={model.host}
      onHost={model.setHost}
      programFilter={{
        selected: model.program,
        onSelect: model.setProgram,
        open: picker.open,
        onOpenChange: picker.setOpen,
        query: picker.query,
        onQuery: picker.setQuery,
        items: picker.items,
        pending: picker.pending,
        error: picker.error,
        onRetry: picker.retry,
      }}
      onClearProgram={
        model.programGone ? () => model.setProgram(null) : undefined
      }
    />
  );
}

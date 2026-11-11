'use client';

import { errorMessage } from '@/shared/api';
import { useProgramDetailPage } from '../model/useProgramDetailPage';
import { ProgramActivities } from './ProgramActivities';
import { ProgramDetailView } from './ProgramDetailView';

/** 프로그램 상세(/programs/{id}): 항목과 고치기 · 숨기기 · 지우기, 아래에 딸린 활동 */
export function ProgramDetailPage({ id }: { id: string }) {
  const model = useProgramDetailPage(id);
  const { program, activities } = model;
  return (
    <ProgramDetailView
      program={program.data}
      error={
        program.isError
          ? errorMessage(program.error, '프로그램을 불러오지 못했어요')
          : null
      }
      onRetry={() => void program.refetch()}
      onGone={model.toList}
    >
      <ProgramActivities
        programId={id}
        data={activities.data}
        loading={activities.isPending || activities.isPlaceholderData}
        error={
          activities.isError
            ? errorMessage(activities.error, '활동을 불러오지 못했어요')
            : null
        }
        onRetry={() => void activities.refetch()}
        total={model.total}
        page={model.page}
        pages={model.pages}
        onPage={model.setPage}
      />
    </ProgramDetailView>
  );
}

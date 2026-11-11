'use client';

import { errorMessage } from '@/shared/api';
import { useProgramDetailPage } from '../model/useProgramDetailPage';
import { ProgramDetailView } from './ProgramDetailView';

/** 프로그램 상세(/programs/{id}): 항목과 고치기 · 숨기기 · 지우기 */
export function ProgramDetailPage({ id }: { id: string }) {
  const { program, toList } = useProgramDetailPage(id);
  return (
    <ProgramDetailView
      program={program.data}
      error={
        program.isError
          ? errorMessage(program.error, '프로그램을 불러오지 못했어요')
          : null
      }
      onRetry={() => void program.refetch()}
      onGone={toList}
    />
  );
}

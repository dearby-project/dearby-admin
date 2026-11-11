'use client';

import { ApiError, errorMessage } from '@/shared/api';
import { useProgramDetailPage } from '../model/useProgramDetailPage';
import { ProgramDetailView } from './ProgramDetailView';

/** 프로그램 상세(/programs/{id}): 항목과 고치기 · 숨기기 · 지우기 */
export function ProgramDetailPage({ id }: { id: string }) {
  const { program, toList } = useProgramDetailPage(id);
  // 다시 받다가 404면(다른 운영자가 지움) 앞서 받은 값 대신 오류를 보인다
  const gone =
    program.error instanceof ApiError && program.error.status === 404;
  return (
    <ProgramDetailView
      program={gone ? undefined : program.data}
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

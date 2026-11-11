'use client';

import { markReport, useRefreshReports } from '@/entities/report';
import { errorMessage } from '@/shared/api';
import { useReportsPage } from '../model/useReportsPage';
import { ReportsView } from './ReportsView';

/** 신고(/reports): 도메인별 · 처리 상태별 신고를 최신순 50건씩. 줄마다 처리함 · 기각 표시 */
export function ReportsPage() {
  const model = useReportsPage();
  const { list, domain } = model;
  const refresh = useRefreshReports();
  return (
    <ReportsView
      data={list.data}
      loading={list.isPending || list.isPlaceholderData}
      error={
        list.isError
          ? errorMessage(list.error, '신고를 불러오지 못했어요')
          : null
      }
      onRetry={() => void list.refetch()}
      total={model.total}
      page={model.page}
      pages={model.pages}
      onPage={model.setPage}
      domain={domain}
      onDomain={model.setDomain}
      status={model.status}
      onStatus={model.setStatus}
      onMark={(id, status) => markReport(domain.apiName, id, status)}
      onRefresh={refresh}
    />
  );
}

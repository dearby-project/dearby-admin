'use client';

import { markInquiry, useRefreshInquiries } from '@/entities/inquiry';
import { errorMessage } from '@/shared/api';
import { useInquiriesPage } from '../model/useInquiriesPage';
import { InquiriesView } from './InquiriesView';

/** 문의(/inquiries): 웹 · 앱 설정의 문의하기로 들어온 문의를 처리 상태별로 최신순 50건씩. 답장은 메일 앱으로 연다 */
export function InquiriesPage() {
  const model = useInquiriesPage();
  const { list } = model;
  const refresh = useRefreshInquiries();
  return (
    <InquiriesView
      data={list.data}
      loading={list.isPending || list.isPlaceholderData}
      error={
        list.isError
          ? errorMessage(list.error, '문의를 불러오지 못했어요')
          : null
      }
      onRetry={() => void list.refetch()}
      total={model.total}
      page={model.page}
      pages={model.pages}
      onPage={model.setPage}
      status={model.status}
      onStatus={model.setStatus}
      onMark={markInquiry}
      onRefresh={refresh}
    />
  );
}

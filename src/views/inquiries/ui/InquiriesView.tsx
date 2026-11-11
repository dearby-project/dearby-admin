import {
  Badge,
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
} from '@dearby/design-system';
import type { Inquiry, InquiryPage } from '@/entities/inquiry';
import { MarkReview } from '@/features/mark-review';
import {
  formatDateTime,
  STATUS_LABEL,
  type ReviewedStatus,
  type StatusFilter,
} from '@/shared/lib';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
  Pager,
  StatusFilterGroup,
} from '@/shared/ui';

const COLUMNS = [
  { label: '보낸 사람', className: 'w-[26%] min-w-44' },
  { label: '내용', className: 'min-w-64' },
  { label: '받은 시각', className: 'w-px whitespace-nowrap' },
  { label: '동작', hidden: true, className: 'w-px' },
];

/** 문의 목록 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function InquiriesView({
  data,
  loading,
  error,
  onRetry,
  total,
  page,
  pages,
  onPage,
  status,
  onStatus,
  onMark,
  onRefresh,
}: {
  data: InquiryPage | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  status: StatusFilter;
  onStatus: (status: StatusFilter) => void;
  onMark: (id: string, status: ReviewedStatus) => Promise<unknown>;
  onRefresh: () => Promise<unknown>;
}) {
  return (
    <>
      <PageHeader
        title="문의"
        actions={
          data && (
            <Text variant="body" tone="muted" tabular>
              {total}건
            </Text>
          )
        }
      />
      <div className="mb-4">
        <StatusFilterGroup
          label="처리 상태"
          value={status}
          onChange={onStatus}
        />
      </div>
      <LoadingRegion loading={loading}>
        {!data && !error ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : data?.items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {status === 'PENDING'
                  ? '답할 문의가 없어요'
                  : '이 조건의 문의가 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption="문의" columns={COLUMNS}>
            {data?.items.map((inquiry) => (
              <InquiryRow
                key={inquiry.id}
                inquiry={inquiry}
                onMark={(next) => onMark(inquiry.id, next)}
                onRefresh={onRefresh}
              />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
      <Pager page={page} pages={pages} onChange={onPage} />
    </>
  );
}

function InquiryRow({
  inquiry,
  onMark,
  onRefresh,
}: {
  inquiry: Inquiry;
  onMark: (status: ReviewedStatus) => Promise<unknown>;
  onRefresh: () => Promise<unknown>;
}) {
  return (
    <DataRow>
      <DataCell header className="align-top">
        <div className="flex flex-col items-start gap-1">
          <span className="break-all">{inquiry.email}</span>
          <div className="flex flex-wrap items-center gap-2">
            {inquiry.senderId && <Badge variant="mint">로그인 사용자</Badge>}
            <Button asChild variant="outline" size="sm">
              {/* 제목 · 본문은 채우지 않는다: 답장은 메일 앱에서 직접 쓴다 */}
              <a
                href={`mailto:${inquiry.email}`}
                aria-label={`${inquiry.email}로 답장하기`}
              >
                답장
              </a>
            </Button>
          </div>
        </div>
      </DataCell>
      <DataCell className="align-top">
        <Text variant="body" className="whitespace-pre-wrap break-words">
          {inquiry.content}
        </Text>
        {inquiry.status !== 'PENDING' && (
          <Text variant="caption" tone="muted" className="mt-1">
            {STATUS_LABEL[inquiry.status]}
            {inquiry.reviewedAt && ` · ${formatDateTime(inquiry.reviewedAt)}`}
          </Text>
        )}
      </DataCell>
      <DataCell className="align-top whitespace-nowrap">
        <Text variant="caption" tone="muted" tabular>
          {formatDateTime(inquiry.createdAt)}
        </Text>
      </DataCell>
      <DataCell className="align-top">
        <MarkReview
          current={inquiry.status}
          subject={`${inquiry.email} 문의`}
          mark={onMark}
          refresh={onRefresh}
        />
      </DataCell>
    </DataRow>
  );
}

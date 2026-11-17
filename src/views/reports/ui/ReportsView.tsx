import {
  Badge,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '@dearby/design-system';
import {
  REASON_LABEL,
  REPORT_DOMAINS,
  reportTargetUrl,
  type Report,
  type ReportDomain,
  type ReportPage,
} from '@/entities/report';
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

const columns = (domain: ReportDomain) => [
  { label: domain.targetLabel, className: 'w-[22%] min-w-32' },
  {
    label: domain.contentLabel ? '메시지 · 사유 · 내용' : '사유 · 내용',
    className: 'min-w-64',
  },
  { label: '신고 시각', className: 'w-px whitespace-nowrap' },
  { label: '동작', hidden: true, className: 'w-px' },
];

/** 신고 목록 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function ReportsView({
  data,
  loading,
  error,
  onRetry,
  total,
  page,
  pages,
  onPage,
  domain,
  onDomain,
  status,
  onStatus,
  onMark,
  onRefresh,
}: {
  data: ReportPage | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  domain: ReportDomain;
  onDomain: (apiName: string) => void;
  status: StatusFilter;
  onStatus: (status: StatusFilter) => void;
  onMark: (id: string, status: ReviewedStatus) => Promise<unknown>;
  onRefresh: () => Promise<unknown>;
}) {
  return (
    <>
      <PageHeader
        title="신고"
        actions={
          data && (
            <Text variant="body" tone="muted" tabular>
              {total}건
            </Text>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {REPORT_DOMAINS.length > 1 && (
          <ToggleGroup
            type="single"
            aria-label="신고 대상 종류"
            value={domain.apiName}
            onValueChange={(next) => {
              if (next) onDomain(next);
            }}
            count={REPORT_DOMAINS.length}
            index={REPORT_DOMAINS.indexOf(domain)}
            className="w-full max-w-xs"
          >
            {REPORT_DOMAINS.map((d) => (
              <ToggleGroupItem key={d.apiName} value={d.apiName}>
                {d.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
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
                  ? '처리할 신고가 없어요'
                  : '이 조건의 신고가 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption={`${domain.label} 신고`} columns={columns(domain)}>
            {data?.items.map((report) => (
              <ReportRow
                key={report.id}
                report={report}
                domain={domain}
                onMark={(next) => onMark(report.id, next)}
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

function ReportRow({
  report,
  domain,
  onMark,
  onRefresh,
}: {
  report: Report;
  domain: ReportDomain;
  onMark: (status: ReviewedStatus) => Promise<unknown>;
  onRefresh: () => Promise<unknown>;
}) {
  const target = domain.splitTarget?.(report.targetDisplayName) ?? {
    name: report.targetDisplayName,
    sub: null,
  };
  const url = reportTargetUrl(domain, target.name);
  const name = url ? (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title="신고할 때의 이름이에요. 지금은 다른 사람이 쓰고 있을 수 있어요"
      className="rounded-sm underline underline-offset-2 hover:decoration-2"
    >
      {target.name}
    </a>
  ) : (
    target.name
  );
  const content = domain.contentLabel ? (report.targetContent ?? null) : null;
  return (
    <DataRow>
      <DataCell header className="break-all align-top">
        {name}
        {target.sub && (
          <Text
            variant="caption"
            tone="muted"
            className="mt-0.5 block break-words"
          >
            {target.sub}
          </Text>
        )}
      </DataCell>
      <DataCell className="align-top">
        {domain.contentLabel && (
          <figure className="mb-2 flex flex-col gap-1">
            <Text as="figcaption" variant="caption" tone="muted">
              {domain.contentLabel}
            </Text>
            {content ? (
              <blockquote className="rounded-md border-l-2 border-border bg-muted px-3 py-2">
                <Text
                  variant="body"
                  className="whitespace-pre-wrap break-words"
                >
                  {content}
                </Text>
              </blockquote>
            ) : (
              <Text variant="body" tone="muted">
                사본이 없어요
              </Text>
            )}
          </figure>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={report.status === 'PENDING' ? 'mint' : 'outline'}>
            {REASON_LABEL[report.reason]}
          </Badge>
          {report.status !== 'PENDING' && (
            <Text variant="caption" tone="muted">
              {STATUS_LABEL[report.status]}
              {report.reviewedAt && ` · ${formatDateTime(report.reviewedAt)}`}
            </Text>
          )}
        </div>
        {report.detail && (
          <Text variant="body" className="mt-1 whitespace-pre-wrap break-words">
            {report.detail}
          </Text>
        )}
      </DataCell>
      <DataCell className="align-top whitespace-nowrap">
        <Text variant="caption" tone="muted" tabular>
          {formatDateTime(report.createdAt)}
        </Text>
      </DataCell>
      <DataCell className="align-top">
        <MarkReview
          current={report.status}
          subject={`${report.targetDisplayName} 신고`}
          mark={onMark}
          refresh={onRefresh}
        />
      </DataCell>
    </DataRow>
  );
}

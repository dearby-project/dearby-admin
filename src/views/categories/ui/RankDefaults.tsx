import Link from 'next/link';
import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  RANK_DEFAULT_KIND_LABEL,
  RANK_DEFAULT_KIND_NOTE,
  type RankDefaultKind,
  type RankOverview,
  type RankRef,
  type RankWithPath,
} from '@/entities/organization-rank';
import {
  ClearRankDefault,
  DetachRank,
  RankDefaultSheet,
} from '@/features/edit-organization-rank';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
} from '@/shared/ui';

const DEFAULT_COLUMNS = [
  { label: '조직 종류' },
  { label: '기본 직급' },
  { label: '동작', hidden: true, className: 'w-px' },
];

const ATTACHMENT_COLUMNS = [
  { label: '조직' },
  { label: '직급' },
  { label: '동작', hidden: true, className: 'w-px' },
];

/** 직급 탭 윗부분이 그릴 값: 종류 기본값 다섯 줄과 직급을 붙인 조직(직급은 한국어 이름 경로) */
export type RankSection = {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  /** 직급 지우기 409 안내가 붙은 곳을 찾는 데 쓴다(DeleteCategory) */
  overview: RankOverview | undefined;
  defaults: { kind: RankDefaultKind; rank: RankWithPath | null }[];
  attachments: { organization: RankRef; rank: RankWithPath }[];
};

/**
 * 조직에서 쓸 직급(상태 없음): 조직 종류마다의 기본 직급과, 특정 조직에 따로 붙인 직급.
 * 조직은 자기에게 붙인 직급 → 상위 조직에 붙인 직급 → 종류 기본값 차례로 쓴다(서버 rank-category.md)
 */
export function RankDefaults({
  loading,
  error,
  onRetry,
  defaults,
  attachments,
}: RankSection) {
  return (
    <LoadingRegion loading={loading} className="mb-8 flex flex-col gap-8">
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <LoadError message={error} onRetry={onRetry} />
      ) : (
        <>
          <section aria-labelledby="rank-defaults-title">
            <Text id="rank-defaults-title" variant="control" className="mb-3">
              종류 기본값
            </Text>
            <DataTable
              caption="조직 종류별 기본 직급"
              columns={DEFAULT_COLUMNS}
            >
              {defaults.map(({ kind, rank }) => (
                <DefaultRow key={kind} kind={kind} rank={rank} />
              ))}
            </DataTable>
          </section>
          <section aria-labelledby="rank-attachments-title">
            <Text
              id="rank-attachments-title"
              variant="control"
              className="mb-3"
            >
              직급을 붙인 조직
            </Text>
            {attachments.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>직급을 붙인 조직이 없어요</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <DataTable
                caption="직급을 붙인 조직"
                columns={ATTACHMENT_COLUMNS}
              >
                {attachments.map(({ organization, rank }) => (
                  <AttachmentRow
                    key={organization.id}
                    organization={organization}
                    rank={rank}
                  />
                ))}
              </DataTable>
            )}
          </section>
        </>
      )}
    </LoadingRegion>
  );
}

function DefaultRow({
  kind,
  rank,
}: {
  kind: RankDefaultKind;
  rank: RankWithPath | null;
}) {
  const label = RANK_DEFAULT_KIND_LABEL[kind];
  const note = RANK_DEFAULT_KIND_NOTE[kind];
  const change = rank ? '바꾸기' : '정하기';
  return (
    <DataRow>
      <DataCell header>
        {label}
        {note && (
          <span className="block text-caption font-normal text-muted-foreground">
            {note}
          </span>
        )}
      </DataCell>
      <DataCell className={rank ? undefined : 'text-muted-foreground'}>
        {rank ? rank.path : '없음'}
      </DataCell>
      <DataCell>
        <div className="flex justify-end gap-2 whitespace-nowrap">
          <RankDefaultSheet
            kind={kind}
            current={rank?.id ?? null}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${label} 기본 직급 ${change}`}
              >
                {change}
              </Button>
            }
          />
          {rank && (
            <ClearRankDefault
              kind={kind}
              trigger={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`${label} 기본 직급 비우기`}
                >
                  비우기
                </Button>
              }
            />
          )}
        </div>
      </DataCell>
    </DataRow>
  );
}

function AttachmentRow({
  organization,
  rank,
}: {
  organization: RankRef;
  rank: RankWithPath;
}) {
  return (
    <DataRow>
      <DataCell header>
        <Link
          href={`/organizations/${organization.id}`}
          className="rounded-sm hover:underline"
        >
          {organization.name}
        </Link>
      </DataCell>
      <DataCell>{rank.path}</DataCell>
      <DataCell>
        <div className="flex justify-end whitespace-nowrap">
          <DetachRank
            organization={organization}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${organization.name}에 붙인 직급 떼기`}
              >
                떼기
              </Button>
            }
          />
        </div>
      </DataCell>
    </DataRow>
  );
}

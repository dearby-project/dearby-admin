import Link from 'next/link';
import { Button, Skeleton } from '@dearby/design-system';
import type { Organization } from '@/entities/organization';
import type { OrganizationRank } from '@/entities/organization-rank';
import { AttachRankSheet, DetachRank } from '@/features/edit-organization-rank';
import { LoadError, LoadingRegion } from '@/shared/ui';

/** 조직 상세가 그릴 쓸 직급: 서버가 준 값에 한국어 이름 경로(직급 나무에서 찾은 "회사 › 사원")를 더한 것 */
export type RankState = {
  data: OrganizationRank | undefined;
  /** 쓸 직급의 뿌리 노드 경로(쓸 직급이 없으면 null) */
  path: string | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
};

/**
 * 조직에서 지금 쓰는 직급과 출처(상태 없음): 이 조직에 붙임(SELF) · 상위 조직에 붙임(ANCESTOR) · 종류 기본값(DEFAULT).
 * 이 조직에 직급을 붙이거나 바꾸고, 붙인 것이 있으면 뗀다
 */
export function RankLine(props: RankLineProps) {
  return (
    <LoadingRegion loading={props.rank.loading}>
      <RankContent {...props} />
    </LoadingRegion>
  );
}

type RankLineProps = {
  organization: Pick<Organization, 'id' | 'name' | 'kind' | 'verified'>;
  rank: RankState;
};

function RankContent({ organization, rank }: RankLineProps) {
  if (rank.loading) return <Skeleton className="h-10 w-48" />;
  if (rank.error)
    return <LoadError message={rank.error} onRetry={rank.onRetry} />;
  const { id, name, kind, verified } = organization;
  const attached =
    rank.data?.source === 'SELF' ? (rank.data.rankCategory?.id ?? null) : null;
  return (
    <div className="flex flex-col gap-2">
      <div>
        {rank.path ?? <span className="text-muted-foreground">없음</span>}
        <span className="block text-caption text-muted-foreground">
          <SourceText rank={rank.data} kind={kind} />
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {/* 미확인 조직은 확인되거나 다른 조직에 합쳐질 조직이라 붙이지 않는다(합치면 붙인 직급이 함께 지워진다) */}
        {(verified || attached) && (
          <AttachRankSheet
            organization={{ id, name }}
            current={attached}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={attached ? '직급 바꾸기' : '직급 붙이기'}
              >
                {attached ? '바꾸기' : '붙이기'}
              </Button>
            }
          />
        )}
        {attached && (
          <DetachRank
            organization={{ id, name }}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label="붙인 직급 떼기"
              >
                떼기
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}

/** 쓰는 직급이 어디서 왔는지(쓸 것이 없으면 까닭: 종류를 모르거나 그 종류의 기본값이 비었다) */
function SourceText({
  rank,
  kind,
}: {
  rank: OrganizationRank | undefined;
  kind: Organization['kind'];
}) {
  switch (rank?.source) {
    case 'SELF':
      return '이 조직에 붙인 직급이에요';
    case 'ANCESTOR':
      return rank.sourceOrganization ? (
        <>
          <Link
            href={`/organizations/${rank.sourceOrganization.id}`}
            className="rounded-sm hover:underline"
          >
            {rank.sourceOrganization.name}
          </Link>
          에 붙인 직급을 물려받아요
        </>
      ) : (
        '상위 조직에 붙인 직급을 물려받아요'
      );
    case 'DEFAULT':
      return '종류 기본값이에요';
    default:
      return kind
        ? '이 종류의 기본값이 비어 있어요'
        : '종류를 몰라 기본값을 쓰지 못해요';
  }
}

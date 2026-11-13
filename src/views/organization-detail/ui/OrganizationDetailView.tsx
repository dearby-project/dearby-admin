import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Icon,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  DESIGNATION_LABELS,
  ESTABLISHMENT_LABELS,
  IDENTIFIER_LABELS,
  KIND_LABELS,
  OrganizationLogo,
  OrganizationName,
  SCHOOL_KIND_LABELS,
  SCHOOL_UNIT_LABELS,
  type Organization,
  type OrganizationPage,
} from '@/entities/organization';
import { OrganizationSheet } from '@/features/edit-organization';
import {
  DeleteOrganization,
  MergeOrganization,
  VerifyOrganization,
} from '@/features/review-organization';
import {
  DataCell,
  DataRow,
  DataTable,
  DetailList,
  LoadError,
  LoadingRegion,
  PageHeader,
  Pager,
} from '@/shared/ui';

import { RankLine, type RankState } from './RankLine';

const COLUMNS = [{ label: '하위 조직' }];

/** 조직 상세 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function OrganizationDetailView({
  organization,
  error,
  onRetry,
  subs,
  childrenError,
  onChildrenRetry,
  childrenLoading,
  rank,
  total,
  page,
  pages,
  onPage,
  onGone,
}: {
  organization: Organization | undefined;
  error: string | null;
  onRetry: () => void;
  subs: OrganizationPage | undefined;
  childrenError: string | null;
  onChildrenRetry: () => void;
  childrenLoading: boolean;
  /** 지금 쓰는 직급과 출처 */
  rank: RankState;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  onGone: () => void;
}) {
  if (!organization)
    return (
      <>
        <PageHeader title="조직" />
        {error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        )}
      </>
    );

  const { name, ancestors, verified } = organization;
  const parent = ancestors.at(-1);
  return (
    <>
      <PageHeader
        title={name}
        actions={
          <>
            <OrganizationSheet
              editing={organization}
              title="조직 고치기"
              trigger={
                <Button type="button" variant="outline" icon="edit">
                  고치기
                </Button>
              }
            />
            {!verified && (
              <>
                <VerifyOrganization
                  organization={organization}
                  trigger={
                    <Button type="button" variant="outline">
                      확인하기
                    </Button>
                  }
                />
                <MergeOrganization
                  organization={organization}
                  onGone={onGone}
                  trigger={
                    <Button type="button" variant="outline">
                      합치기
                    </Button>
                  }
                />
              </>
            )}
            <DeleteOrganization
              organization={organization}
              onGone={onGone}
              trigger={
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive"
                >
                  지우기
                </Button>
              }
            />
          </>
        }
      />
      <nav aria-label="경로" className="-mt-3 mb-5">
        <ol className="flex flex-wrap items-center gap-1 text-caption text-muted-foreground">
          <li>
            <Link href="/organizations" className="rounded-sm hover:underline">
              조직
            </Link>
          </li>
          {ancestors.map((item) => (
            <li key={item.id} className="flex items-center gap-1">
              <Icon name="chevronRight" size={12} />
              <Link
                href={`/organizations/${item.id}`}
                className="rounded-sm hover:underline"
              >
                {item.name}
              </Link>
            </li>
          ))}
          <li className="flex items-center gap-1" aria-current="page">
            <Icon name="chevronRight" size={12} />
            {name}
          </li>
        </ol>
      </nav>
      <div className="mb-6 flex items-center gap-4">
        <OrganizationLogo {...organization} size="lg" />
        <Badge variant={verified ? 'mint' : 'outline'}>
          {verified ? '확인됨' : '미확인'}
        </Badge>
      </div>
      <DetailList
        items={[
          {
            label: '상위 조직',
            value: parent ? (
              <Link
                href={`/organizations/${parent.id}`}
                className="hover:underline"
              >
                {parent.name}
              </Link>
            ) : (
              '없음 (최상위 조직)'
            ),
          },
          {
            label: '로고',
            value: organization.logoUrl
              ? organization.logoInherited
                ? '상위 조직의 로고를 이어 써요'
                : '있음'
              : '없음',
          },
          {
            label: '브랜드 색',
            value: organization.brandColor ? (
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-4 rounded-sm border border-border"
                  style={{ backgroundColor: organization.brandColor }}
                />
                <span>{organization.brandColor}</span>
              </span>
            ) : (
              '없음'
            ),
          },
          { label: '첫 글자', value: organization.initial },
          ...detailItems(
            organization,
            <RankLine organization={organization} rank={rank} />,
          ),
        ]}
      />
      {verified && (
        <section aria-labelledby="children-title" className="mt-8">
          <Text
            id="children-title"
            variant="control"
            className="mb-3 flex items-center gap-3"
          >
            하위 조직
            {subs && (
              <Text variant="body" tone="muted" tabular>
                {total}개
              </Text>
            )}
            <OrganizationSheet
              parent={{
                ...organization,
                // 상세 응답에는 요약의 ancestorNames와 목록의 isBusinessGroup이 없다: 상위 사슬과 식별 번호(같은 정의: 계약 "목록 항목")로 채운다
                ancestorNames: ancestors.map((item) => item.name),
                isBusinessGroup: organization.identifiers.some(
                  ({ source }) => source === 'FTC_BUSINESS_GROUP_CODE',
                ),
              }}
              title={`${name} 아래에 만들기`}
              trigger={
                <Button type="button" variant="outline" size="sm" icon="add">
                  하위 조직 만들기
                </Button>
              }
            />
          </Text>
          <LoadingRegion loading={childrenLoading}>
            {childrenError ? (
              <LoadError message={childrenError} onRetry={onChildrenRetry} />
            ) : !subs ? (
              <Skeleton className="h-16 w-full" />
            ) : subs.items.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>하위 조직이 없어요</EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <DataTable caption="하위 조직" columns={COLUMNS}>
                {subs.items.map((child) => (
                  <DataRow key={child.id}>
                    <DataCell header>
                      <Link
                        href={`/organizations/${child.id}`}
                        className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <OrganizationLogo {...child} />
                        <OrganizationName
                          name={child.name}
                          ancestorNames={[]}
                          isBusinessGroup={child.isBusinessGroup}
                          region={child.region}
                        />
                        <Icon
                          name="chevronRight"
                          size={16}
                          className="ml-auto shrink-0 text-muted-foreground"
                        />
                      </Link>
                    </DataCell>
                  </DataRow>
                ))}
              </DataTable>
            )}
          </LoadingRegion>
          <Pager page={page} pages={pages} onChange={onPage} />
        </section>
      )}
    </>
  );
}

/** 값이 있는 칸만 보인다(종류 · 학교 세부 · 홈페이지 · 주소 · 좌표 · 식별 번호 · 연도별 표시). 직급은 종류에 따라 정해지므로 종류 · 학교 세부 다음에 둔다 */
function detailItems(organization: Organization, rank: ReactNode) {
  const { kind, school, homepageDomain, address, coordinates } = organization;
  const items: { label: string; value: ReactNode }[] = [];
  if (kind) items.push({ label: '종류', value: KIND_LABELS[kind] });
  if (school) {
    const parts = [
      school.unit && SCHOOL_UNIT_LABELS[school.unit],
      school.kind && SCHOOL_KIND_LABELS[school.kind],
      school.establishment && ESTABLISHMENT_LABELS[school.establishment],
      school.hasMedicalSchool && '의학 계열 있음',
    ].filter(Boolean);
    if (parts.length > 0)
      items.push({ label: '학교 세부', value: parts.join(' · ') });
  }
  items.push({ label: '직급', value: rank });
  if (homepageDomain)
    items.push({
      label: '홈페이지',
      value: <span>{homepageDomain}</span>,
    });
  if (address?.road) items.push({ label: '도로명 주소', value: address.road });
  if (address?.lot) items.push({ label: '지번 주소', value: address.lot });
  if (coordinates)
    items.push({
      label: '좌표',
      value: (
        <span>
          {coordinates.latitude}, {coordinates.longitude}
        </span>
      ),
    });
  for (const { source, value } of organization.identifiers)
    items.push({
      label: IDENTIFIER_LABELS[source],
      value: <span>{value}</span>,
    });
  for (const {
    kind: designation,
    year,
    sourceUrl,
  } of organization.designations)
    items.push({
      label: `${year}년 기준`,
      value: sourceUrl ? (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="hover:underline"
        >
          {DESIGNATION_LABELS[designation]}
        </a>
      ) : (
        DESIGNATION_LABELS[designation]
      ),
    });
  return items;
}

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
  OrganizationLogo,
  type Organization,
  type OrganizationPage,
  type OrganizationSummary,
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
        </ol>
      </nav>
      <div className="mb-6 flex items-center gap-4">
        <OrganizationLogo logoUrl={organization.logoUrl} size="lg" />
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
                <span className="font-mono">{organization.brandColor}</span>
              </span>
            ) : (
              '없음'
            ),
          },
          { label: '첫 글자', value: organization.initial },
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
              parent={summary(organization)}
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
                        <OrganizationLogo logoUrl={child.logoUrl} />
                        <span className="min-w-0 break-words">
                          {child.name}
                        </span>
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

const summary = ({
  id,
  name,
  logoUrl,
  brandColor,
  initial,
}: Organization): OrganizationSummary => ({
  id,
  name,
  logoUrl,
  brandColor,
  initial,
});

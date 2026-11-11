import Link from 'next/link';
import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Icon,
  Input,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  OrganizationLogo,
  type OrganizationPage,
  type OrganizationSummary,
} from '@/entities/organization';
import { OrganizationSheet } from '@/features/edit-organization';
import { DeleteOrganization } from '@/features/review-organization';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
  Pager,
} from '@/shared/ui';

const COLUMNS = [
  { label: '이름' },
  { label: '동작', hidden: true, className: 'w-px' },
];

/** 조직 목록 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function OrganizationsView({
  data,
  loading,
  error,
  onRetry,
  total,
  page,
  pages,
  onPage,
  filter,
  onFilter,
  items,
}: {
  data: OrganizationPage | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  filter: string;
  onFilter: (value: string) => void;
  items: OrganizationSummary[];
}) {
  return (
    <>
      <PageHeader
        title="조직"
        actions={
          <>
            {data && (
              <Text variant="body" tone="muted" tabular>
                {total}개
              </Text>
            )}
            <Button asChild variant="outline">
              <Link href="/organizations/unverified">미확인 조직</Link>
            </Button>
            <OrganizationSheet
              title="조직 만들기"
              trigger={
                <Button type="button" variant="mint" icon="add">
                  만들기
                </Button>
              }
            />
          </>
        }
      />
      <div className="mb-4 max-w-sm">
        <Input
          type="search"
          value={filter}
          onChange={(e) => onFilter(e.target.value)}
          placeholder="이 쪽에서 이름 찾기"
          aria-label="이 쪽에서 이름 찾기"
          autoComplete="off"
          className="h-11 rounded-md bg-muted px-4"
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
        ) : items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {filter.trim() ? '이 쪽에는 없어요' : '아직 조직이 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption="조직" columns={COLUMNS}>
            {items.map((organization) => (
              <OrganizationRow
                key={organization.id}
                organization={organization}
              />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
      <Pager page={page} pages={pages} onChange={onPage} />
    </>
  );
}

function OrganizationRow({
  organization,
}: {
  organization: OrganizationSummary;
}) {
  const { id, name, logoUrl } = organization;
  return (
    <DataRow>
      <DataCell header>
        <Link
          href={`/organizations/${id}`}
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <OrganizationLogo logoUrl={logoUrl} />
          <span className="min-w-0 break-words">{name}</span>
          <Icon
            name="chevronRight"
            size={16}
            className="ml-auto shrink-0 text-muted-foreground"
          />
        </Link>
      </DataCell>
      <DataCell>
        <div className="flex justify-end gap-2 whitespace-nowrap">
          <DeleteOrganization
            organization={organization}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                aria-label={`${name} 지우기`}
              >
                지우기
              </Button>
            }
          />
        </div>
      </DataCell>
    </DataRow>
  );
}

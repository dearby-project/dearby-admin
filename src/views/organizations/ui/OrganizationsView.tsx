import Link from 'next/link';
import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Input,
  Skeleton,
  Text,
} from '@dearby/design-system';
import { type OrganizationPage } from '@/entities/organization';
import { OrganizationSheet } from '@/features/edit-organization';
import {
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
  Pager,
} from '@/shared/ui';
import type { Category } from '../model/categories';
import { CategoryNav } from './CategoryNav';
import { OrganizationBranch } from './OrganizationBranch';
import { OrganizationTreeRow } from './OrganizationTreeRow';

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
  searching,
  categories,
  category,
  onCategory,
  opened,
  onToggle,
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
  /** 이름 검색 중인지(검색 중에는 평평한 목록, 아니면 최상위 조직을 나무로 펼친다) */
  searching: boolean;
  categories: Category[];
  category: Category;
  onCategory: (category: Category) => void;
  /** 펼친 조직 id */
  opened: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  return (
    <>
      <PageHeader
        title="조직"
        actions={
          <>
            {data && (
              <Text variant="body" tone="muted" tabular>
                {searching ? '' : '최상위 '}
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
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <CategoryNav
          categories={categories}
          current={category}
          onSelect={onCategory}
        />
        <div className="min-w-0">
          <div className="mb-4 max-w-sm">
            <Input
              type="search"
              value={filter}
              onChange={(e) => onFilter(e.target.value)}
              placeholder="조직 이름 찾기"
              aria-label="조직 이름 찾기"
              autoComplete="off"
              className="h-11 rounded-md border border-border px-4"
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
            ) : !data ? null : data.items.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>
                    {searching
                      ? '찾는 조직이 없어요'
                      : category.id === 'all'
                        ? '아직 조직이 없어요'
                        : `아직 ${category.label} 조직이 없어요`}
                  </EmptyTitle>
                </EmptyHeader>
              </Empty>
            ) : (
              <DataTable caption="조직" columns={COLUMNS}>
                {data.items.map((organization) =>
                  searching ? (
                    <OrganizationTreeRow
                      key={organization.id}
                      organization={organization}
                    />
                  ) : (
                    <OrganizationNode
                      key={organization.id}
                      organization={organization}
                      opened={opened}
                      onToggle={onToggle}
                    />
                  ),
                )}
              </DataTable>
            )}
          </LoadingRegion>
          <Pager page={page} pages={pages} onChange={onPage} />
        </div>
      </div>
    </>
  );
}

/** 최상위 조직 한 줄과, 펼쳐져 있으면 그 아래 가지 */
function OrganizationNode({
  organization,
  opened,
  onToggle,
}: {
  organization: OrganizationPage['items'][number];
  opened: ReadonlySet<string>;
  onToggle: (id: string) => void;
}) {
  const expanded = opened.has(organization.id);
  return (
    <>
      <OrganizationTreeRow
        organization={organization}
        expanded={expanded}
        onToggle={onToggle}
      />
      {expanded && organization.childCount > 0 && (
        <OrganizationBranch
          parentId={organization.id}
          depth={1}
          trail={[{ id: organization.id, name: organization.name }]}
          opened={opened}
          onToggle={onToggle}
        />
      )}
    </>
  );
}

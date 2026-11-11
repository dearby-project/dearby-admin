'use client';

import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
} from '@dearby/design-system';
import {
  flattenTree,
  useJobCategoryTree,
  type JobCategoryRow,
} from '@/entities/job-category';
import {
  DeleteJobCategory,
  JobCategorySheet,
} from '@/features/edit-job-category';
import { errorMessage } from '@/shared/api';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
} from '@/shared/ui';

const COLUMNS = [
  { label: '이름' },
  { label: '영어 이름' },
  { label: '별칭' },
  { label: '순서', className: 'w-20' },
  { label: '동작', hidden: true, className: 'w-px' },
];

// 깊이마다 들여 쓰는 폭(px)
const INDENT = 24;

/**
 * 직무 분류(/job-categories): 나무를 표 하나로 펼쳐 보인다(형제는 서버 순서). 이름은 언어마다의 글(names)을 그린다.
 * 줄마다 아래에 추가 · 고치기 · 지우기, 화면 머리에 맨 위 단계 만들기
 */
export function JobCategoriesPage() {
  const tree = useJobCategoryTree();
  const rows = tree.data ? flattenTree(tree.data) : [];

  return (
    <>
      <PageHeader
        title="직무 분류"
        actions={
          tree.isSuccess && (
            <JobCategorySheet
              rows={rows}
              title="직무 분류 만들기"
              trigger={
                <Button type="button" variant="mint" icon="add">
                  만들기
                </Button>
              }
            />
          )
        }
      />
      <LoadingRegion loading={tree.isPending}>
        {tree.isPending ? (
          <TableSkeleton />
        ) : tree.isError ? (
          <LoadError
            message={errorMessage(tree.error, '직무 분류를 불러오지 못했어요')}
            onRetry={() => void tree.refetch()}
          />
        ) : rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>아직 직무 분류가 없어요</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption="직무 분류 나무" columns={COLUMNS}>
            {rows.map((row) => (
              <JobCategoryTableRow key={row.node.id} row={row} rows={rows} />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
    </>
  );
}

function JobCategoryTableRow({
  row,
  rows,
}: {
  row: JobCategoryRow;
  rows: JobCategoryRow[];
}) {
  const { names, position, aliases } = row.node;
  const parentPath = row.path.slice(0, -1).join(' › ');
  return (
    <DataRow>
      <DataCell header>
        <span
          className="block"
          style={{ paddingInlineStart: row.depth * INDENT }}
        >
          {names.ko}
          {parentPath && <span className="sr-only">, {parentPath} 아래</span>}
        </span>
      </DataCell>
      <DataCell className="text-muted-foreground">
        {names.en ? <span lang="en">{names.en}</span> : '없음'}
      </DataCell>
      <DataCell className="break-words text-muted-foreground">
        {aliases.length > 0 ? aliases.join(', ') : '없음'}
      </DataCell>
      <DataCell className="tabular-nums">{position}</DataCell>
      <DataCell>
        <div className="flex justify-end gap-2 whitespace-nowrap">
          <JobCategorySheet
            rows={rows}
            parentId={row.node.id}
            title={`${names.ko} 아래에 만들기`}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${names.ko} 아래에 추가`}
              >
                아래에 추가
              </Button>
            }
          />
          <JobCategorySheet
            rows={rows}
            editing={row}
            title="직무 분류 고치기"
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`${names.ko} 고치기`}
              >
                고치기
              </Button>
            }
          />
          <DeleteJobCategory
            row={row}
            trigger={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                aria-label={`${names.ko} 지우기`}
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

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-6 w-full" />
      ))}
    </div>
  );
}

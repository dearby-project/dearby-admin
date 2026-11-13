import {
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  CATEGORY_KIND_LABEL,
  type CategoryKind,
  type CategoryRow,
} from '@/entities/category';
import { CategorySheet, DeleteCategory } from '@/features/edit-category';
import type { RankOverview } from '@/entities/organization-rank';
import {
  DataCell,
  DataRow,
  DataTable,
  LoadError,
  LoadingRegion,
  PageHeader,
} from '@/shared/ui';
import { KindTabs } from './KindTabs';
import { RankDefaults, type RankSection } from './RankDefaults';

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
 * 분류 그리기(상태 없음): 값과 동작은 모두 props로 받는다. 나무를 표 하나로 펼쳐 보인다(형제는 서버 순서).
 * 이름은 언어마다의 글(names)을 그린다. 줄마다 아래에 추가 · 고치기 · 지우기, 화면 머리에 맨 위 단계 만들기.
 * 직급 탭은 나무 위에 조직 종류 기본값과 직급을 붙인 조직을 보인다
 */
export function CategoriesView({
  kind,
  onKind,
  rows,
  ranks,
  loading,
  error,
  onRetry,
}: {
  kind: CategoryKind;
  onKind: (kind: CategoryKind) => void;
  /** 펼친 나무(아직 못 받았으면 없음) */
  rows: CategoryRow[] | undefined;
  /** 직급 탭에서만: 조직 종류 기본값과 직급을 붙인 조직 */
  ranks: RankSection | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const label = `${CATEGORY_KIND_LABEL[kind]} 분류`;
  return (
    <>
      <PageHeader
        title="분류"
        actions={
          rows &&
          !error && (
            // 열어 둔 채 뒤로 가기로 탭이 바뀌어도 이전 종류의 입력이 남지 않게 종류마다 새로 그린다
            <CategorySheet
              key={kind}
              kind={kind}
              rows={rows}
              title={`${label} 만들기`}
              trigger={
                <Button type="button" variant="mint" icon="add">
                  만들기
                </Button>
              }
            />
          )
        }
      />
      <KindTabs value={kind} onChange={onKind} />
      {ranks && (
        <>
          <RankDefaults {...ranks} />
          <Text variant="control" className="mb-3">
            {label} 나무
          </Text>
        </>
      )}
      <LoadingRegion loading={loading}>
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : !rows || rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>아직 {label}가 없어요</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption={`${label} 나무`} columns={COLUMNS}>
            {rows.map((row) => (
              <CategoryTableRow
                key={row.node.id}
                kind={kind}
                row={row}
                rows={rows}
                overview={ranks?.overview}
              />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
    </>
  );
}

function CategoryTableRow({
  kind,
  row,
  rows,
  overview,
}: {
  kind: CategoryKind;
  row: CategoryRow;
  rows: CategoryRow[];
  overview: RankOverview | undefined;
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
          <CategorySheet
            kind={kind}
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
          <CategorySheet
            kind={kind}
            rows={rows}
            editing={row}
            title={`${CATEGORY_KIND_LABEL[kind]} 분류 고치기`}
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
          <DeleteCategory
            kind={kind}
            row={row}
            overview={overview}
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

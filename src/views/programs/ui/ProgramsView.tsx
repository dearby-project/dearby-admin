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
  kindLabel,
  ProgramLogo,
  VISIBILITY_LABELS,
  type Program,
  type ProgramPage,
} from '@/entities/program';
import { ProgramSheet } from '@/features/edit-program';
import { DeleteProgram } from '@/features/manage-program';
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
  { label: '종류', className: 'whitespace-nowrap' },
  { label: '공개 범위', className: 'whitespace-nowrap' },
  { label: '활동', className: 'whitespace-nowrap' },
  { label: '동작', hidden: true, className: 'w-px' },
];

/** 프로그램 목록 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function ProgramsView({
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
  onCreated,
}: {
  data: ProgramPage | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  total: number;
  page: number;
  pages: number;
  onPage: (page: number) => void;
  filter: string;
  onFilter: (value: string) => void;
  items: Program[];
  onCreated: (program: Program) => void;
}) {
  return (
    <>
      <PageHeader
        title="프로그램"
        actions={
          <>
            {data && (
              <Text variant="body" tone="muted" tabular>
                {total}개
              </Text>
            )}
            <ProgramSheet
              title="프로그램 만들기"
              onCreated={onCreated}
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
                {filter.trim() ? '이 쪽에는 없어요' : '아직 프로그램이 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption="프로그램" columns={COLUMNS}>
            {items.map((program) => (
              <ProgramRow key={program.id} program={program} />
            ))}
          </DataTable>
        )}
      </LoadingRegion>
      <Pager page={page} pages={pages} onChange={onPage} />
    </>
  );
}

function ProgramRow({ program }: { program: Program }) {
  const { id, name, host, activityCounts: counts } = program;
  return (
    <DataRow>
      <DataCell header>
        <Link
          href={`/programs/${id}`}
          className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ProgramLogo program={program} />
          <span className="flex min-w-0 flex-col">
            <span className="break-words">{name}</span>
            {host && (
              <Text variant="caption" tone="muted" className="break-words">
                {host.name}
              </Text>
            )}
          </span>
          <Icon
            name="chevronRight"
            size={16}
            className="ml-auto shrink-0 text-muted-foreground"
          />
        </Link>
      </DataCell>
      <DataCell className="whitespace-nowrap">
        {kindLabel(program.kind)}
      </DataCell>
      <DataCell className="whitespace-nowrap">
        {VISIBILITY_LABELS[program.visibility] ?? program.visibility}
      </DataCell>
      <DataCell className="whitespace-nowrap tabular-nums">
        모집 중 {counts.open} · 예정 {counts.upcoming} · 지난 {counts.closed}
      </DataCell>
      <DataCell>
        <div className="flex justify-end gap-2 whitespace-nowrap">
          <DeleteProgram
            program={program}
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

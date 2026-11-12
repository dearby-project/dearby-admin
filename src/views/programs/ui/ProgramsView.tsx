import Link from 'next/link';
import {
  Badge,
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Icon,
  Input,
  Segmented,
  Skeleton,
  Text,
} from '@dearby/design-system';
import {
  kindLabel,
  ProgramLogo,
  VISIBILITY_LABELS,
  type Program,
  type ProgramHostFilter,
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

const HOSTS = ['ALL', 'ORGANIZATION', 'USER'] as const;
const HOST_LABELS = { ALL: '전체', ORGANIZATION: '조직', USER: '사용자' };

const COLUMNS = [
  { label: '이름' },
  { label: '종류', className: 'whitespace-nowrap' },
  { label: '상태', className: 'whitespace-nowrap' },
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
  search,
  onSearch,
  searching,
  host,
  onHost,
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
  search: string;
  onSearch: (value: string) => void;
  /** 검색 중인지(빈 목록의 글이 달라진다) */
  searching: boolean;
  host: ProgramHostFilter;
  onHost: (host: ProgramHostFilter) => void;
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
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="이름 찾기"
          aria-label="프로그램 이름 찾기"
          maxLength={100}
          autoComplete="off"
          className="h-11 max-w-sm rounded-md border border-border px-4"
        />
        <Segmented
          label="여는 쪽"
          items={HOSTS}
          value={host ?? 'ALL'}
          labels={HOST_LABELS}
          onChange={(value) => onHost(value === 'ALL' ? null : value)}
          className="w-64"
        />
      </div>
      <LoadingRegion loading={loading}>
        {error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : !data ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {searching || host
                  ? '찾는 프로그램이 없어요'
                  : '아직 프로그램이 없어요'}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <DataTable caption="프로그램" columns={COLUMNS}>
            {data.items.map((program) => (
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
        <span className="flex flex-wrap gap-1.5">
          <Badge variant="outline">
            {VISIBILITY_LABELS[program.visibility] ?? program.visibility}
          </Badge>
          {program.hiddenAt && <Badge variant="destructive">숨김</Badge>}
        </span>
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

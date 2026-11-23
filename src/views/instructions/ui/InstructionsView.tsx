import { useState } from 'react';
import {
  Badge,
  Button,
  Empty,
  EmptyHeader,
  EmptyTitle,
  Skeleton,
  Text,
  ToggleGroup,
  ToggleGroupItem,
} from '@dearby/design-system';
import {
  INSTRUCTION_SOURCE_LABELS,
  InstructionStatusBadge,
  personLabel,
  SeriesSelect,
  type CollectionInstruction,
  type CollectionOptimization,
  type InstructionActivation,
  type InstructionHistory,
  type InstructionScope,
} from '@/entities/collection';
import {
  ActivateInstruction,
  DiscardInstruction,
  RequestOptimization,
  WriteInstruction,
} from '@/features/manage-instruction';
import { formatDateTime } from '@/shared/lib';
import {
  DataCell,
  DataRow,
  DataTable,
  DiffView,
  LoadError,
  LoadingRegion,
  PageHeader,
  Section,
} from '@/shared/ui';
import { CollectionNav } from '@/widgets/collection-nav';
import { OptimizationsSection } from './OptimizationsSection';

const SCOPES: { value: InstructionScope; label: string }[] = [
  { value: 'COMMON', label: '공통 지침' },
  { value: 'PROGRAM', label: '시리즈 지침' },
];

/** 지침 화면 그리기(상태 없음): 값과 동작은 모두 props로 받는다 */
export function InstructionsView({
  scope,
  onScope,
  programId,
  onProgramId,
  ready,
  history,
  loading,
  error,
  onRetry,
  optimizations,
  optimizationsLoading,
  optimizationsError,
  onRetryOptimizations,
  compareId,
  onCompare,
}: {
  scope: InstructionScope;
  onScope: (scope: InstructionScope) => void;
  programId: string;
  onProgramId: (programId: string) => void;
  /** 시리즈 지침이면 시리즈를 골랐는지 */
  ready: boolean;
  history: InstructionHistory | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  optimizations: CollectionOptimization[] | undefined;
  optimizationsLoading: boolean;
  optimizationsError: string | null;
  onRetryOptimizations: () => void;
  compareId: string | null;
  onCompare: (id: string | null) => void;
}) {
  const active = history?.versions.find((v) => v.status === 'ACTIVE');
  return (
    <>
      <PageHeader
        title="지침"
        actions={
          ready && (
            <>
              <WriteInstruction
                key={`${scope}-${programId}-${active?.id ?? ''}`}
                scope={scope}
                programId={programId || null}
                initialBody={active?.body ?? ''}
                trigger={
                  <Button type="button" variant="outline" icon="edit">
                    새 판 쓰기
                  </Button>
                }
              />
              <RequestOptimization
                scope={scope}
                programId={programId || null}
              />
            </>
          )
        }
      />
      <CollectionNav />
      <div className="mb-5 flex flex-col gap-3">
        <ToggleGroup
          type="single"
          aria-label="지침 범위"
          value={scope}
          onValueChange={(next) => {
            if (next) onScope(next as InstructionScope);
          }}
          count={SCOPES.length}
          index={SCOPES.findIndex((s) => s.value === scope)}
          className="w-full max-w-sm"
        >
          {SCOPES.map((s) => (
            <ToggleGroupItem key={s.value} value={s.value}>
              {s.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {scope === 'PROGRAM' && (
          <div className="max-w-sm">
            <SeriesSelect
              value={programId}
              onChange={onProgramId}
              noneLabel="시리즈를 골라 주세요"
            />
          </div>
        )}
        <Text variant="caption" tone="muted" className="px-1">
          {scope === 'COMMON'
            ? '모든 시리즈의 수집에 시스템 프롬프트로 들어가요'
            : '이 시리즈의 수집에만 "시리즈 지침" 절로 들어가요'}
        </Text>
      </div>
      {!ready ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>시리즈를 골라 주세요</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-6">
          <LoadingRegion loading={loading}>
            {error ? (
              <LoadError message={error} onRetry={onRetry} />
            ) : !history ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <>
                <Section title="판">
                  {history.versions.length === 0 ? (
                    <Text variant="body" tone="muted" className="px-1">
                      아직 판이 없어요. 새 판을 써서 시작해 주세요
                    </Text>
                  ) : (
                    <VersionsTable versions={history.versions} />
                  )}
                </Section>
                <div className="mt-6">
                  <OptimizationsSection
                    versions={history.versions}
                    optimizations={optimizations}
                    loading={optimizationsLoading}
                    error={optimizationsError}
                    onRetry={onRetryOptimizations}
                    compareId={compareId}
                    onCompare={onCompare}
                  />
                </div>
                <div className="mt-6">
                  <ActivationsSection
                    activations={history.activations}
                    versions={history.versions}
                  />
                </div>
              </>
            )}
          </LoadingRegion>
        </div>
      )}
    </>
  );
}

const VERSION_COLUMNS = [
  { label: '판', className: 'whitespace-nowrap' },
  { label: '출처', className: 'whitespace-nowrap' },
  { label: '메모', className: 'min-w-40' },
  { label: '만든 때', className: 'whitespace-nowrap' },
  { label: '적용한 때', className: 'whitespace-nowrap' },
  { label: '동작', hidden: true, className: 'w-px' },
];

function VersionsTable({ versions }: { versions: CollectionInstruction[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <DataTable caption="지침 판" columns={VERSION_COLUMNS}>
      {versions.flatMap((version) => {
        const open = openId === version.id;
        const base = versions.find((v) => v.id === version.baseId);
        return [
          <DataRow key={version.id}>
            <DataCell header className="align-top whitespace-nowrap">
              <span className="flex items-center gap-2">
                <span className="tabular-nums">{version.version}판</span>
                <InstructionStatusBadge status={version.status} />
              </span>
            </DataCell>
            <DataCell className="align-top whitespace-nowrap">
              {INSTRUCTION_SOURCE_LABELS[version.source]}
              {version.createdByUser && (
                <Text variant="caption" tone="muted">
                  {personLabel(version.createdByUser)}
                </Text>
              )}
            </DataCell>
            <DataCell className="align-top">
              {version.note ? (
                <span className="whitespace-pre-wrap break-words">
                  {version.note}
                </span>
              ) : (
                <Text variant="caption" tone="muted">
                  없음
                </Text>
              )}
            </DataCell>
            <DataCell className="align-top whitespace-nowrap">
              <Text variant="caption" tone="muted" tabular>
                {formatDateTime(version.createdAt)}
              </Text>
            </DataCell>
            <DataCell className="align-top whitespace-nowrap">
              <Text variant="caption" tone="muted" tabular>
                {version.activatedAt
                  ? formatDateTime(version.activatedAt)
                  : '적용한 적 없음'}
              </Text>
            </DataCell>
            <DataCell className="w-px whitespace-nowrap align-top">
              <div className="flex justify-end gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-expanded={open}
                  aria-label={`${version.version}판 본문 ${open ? '접기' : '보기'}`}
                  onClick={() => setOpenId(open ? null : version.id)}
                >
                  {open ? '접기' : '본문'}
                </Button>
                {(version.status === 'CANDIDATE' ||
                  version.status === 'RETIRED') && (
                  <ActivateInstruction instruction={version} />
                )}
                {version.status === 'CANDIDATE' && (
                  <DiscardInstruction instruction={version} />
                )}
              </div>
            </DataCell>
          </DataRow>,
          open && (
            <DataRow key={`${version.id}-body`}>
              <DataCell colSpan={VERSION_COLUMNS.length}>
                <div className="flex flex-col gap-4">
                  <pre
                    tabIndex={0}
                    aria-label={`${version.version}판 본문`}
                    className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-md border border-border p-3 text-caption leading-relaxed"
                  >
                    {version.body}
                  </pre>
                  {base && (
                    <div className="flex flex-col gap-2">
                      <Text variant="control" className="px-1">
                        {base.version}판에서 달라진 곳
                      </Text>
                      <DiffView
                        before={base.body}
                        after={version.body}
                        label={`${base.version}판과 ${version.version}판의 차이`}
                      />
                    </div>
                  )}
                </div>
              </DataCell>
            </DataRow>
          ),
        ];
      })}
    </DataTable>
  );
}

const ACTIVATION_COLUMNS = [
  { label: '적용한 판', className: 'whitespace-nowrap' },
  { label: '물러난 판', className: 'whitespace-nowrap' },
  { label: '적용한 사람', className: 'whitespace-nowrap' },
  { label: '적용한 때', className: 'whitespace-nowrap' },
];

function ActivationsSection({
  activations,
  versions,
}: {
  activations: InstructionActivation[];
  versions: CollectionInstruction[];
}) {
  const name = (id: string | null) => {
    if (!id) return '없음';
    const found = versions.find((v) => v.id === id);
    return found ? `${found.version}판` : '알 수 없음';
  };
  return (
    <Section title="적용 기록">
      {activations.length === 0 ? (
        <Text variant="body" tone="muted" className="px-1">
          적용한 기록이 없어요
        </Text>
      ) : (
        <DataTable caption="지침 적용 기록" columns={ACTIVATION_COLUMNS}>
          {activations.map((activation) => (
            <DataRow key={activation.id}>
              <DataCell header className="whitespace-nowrap tabular-nums">
                {name(activation.instructionId)}
              </DataCell>
              <DataCell className="whitespace-nowrap tabular-nums">
                {name(activation.previousId)}
              </DataCell>
              <DataCell className="whitespace-nowrap">
                {activation.activatedByUser ? (
                  <Badge variant="outline">
                    {personLabel(activation.activatedByUser)}
                  </Badge>
                ) : (
                  <Text variant="caption" tone="muted">
                    시스템
                  </Text>
                )}
              </DataCell>
              <DataCell className="whitespace-nowrap">
                <Text variant="caption" tone="muted" tabular>
                  {formatDateTime(activation.activatedAt)}
                </Text>
              </DataCell>
            </DataRow>
          ))}
        </DataTable>
      )}
    </Section>
  );
}

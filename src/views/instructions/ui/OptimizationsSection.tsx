import { Badge, Button, Skeleton, Text } from '@dearby/design-system';
import {
  fieldLabel,
  FIELDS,
  OptimizationStatusBadge,
  percent,
  personLabel,
  pointDelta,
  type AccuracySplit,
  type CollectionInstruction,
  type CollectionOptimization,
  type FieldAccuracy,
} from '@/entities/collection';
import {
  ActivateInstruction,
  DiscardInstruction,
} from '@/features/manage-instruction';
import { formatDateTime } from '@/shared/lib';
import {
  DataCell,
  DataRow,
  DataTable,
  DiffView,
  LoadError,
  Section,
} from '@/shared/ui';

const COLUMNS = [
  { label: '요청한 때', className: 'whitespace-nowrap' },
  { label: '상태', className: 'whitespace-nowrap' },
  { label: '라벨', className: 'whitespace-nowrap' },
  { label: '일치율', className: 'min-w-48' },
  { label: '메모', className: 'min-w-40' },
  { label: '동작', hidden: true, className: 'w-px' },
];

/** 최적화 목록(상태 · 라벨 수 · 전후 일치율)과 고른 후보의 비교(칸별 일치율 · 바뀐 지침 diff · 적용 · 버리기) */
export function OptimizationsSection({
  versions,
  optimizations,
  loading,
  error,
  onRetry,
  compareId,
  onCompare,
}: {
  versions: CollectionInstruction[];
  optimizations: CollectionOptimization[] | undefined;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  compareId: string | null;
  onCompare: (id: string | null) => void;
}) {
  const compared = optimizations?.find((o) => o.id === compareId);
  return (
    <div className="flex flex-col gap-6">
      <Section title="최적화">
        {error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : loading || !optimizations ? (
          <Skeleton className="h-24 w-full" />
        ) : optimizations.length === 0 ? (
          <Text variant="body" tone="muted" className="px-1">
            최적화한 적이 없어요. 정답 라벨이 쌓이면 최적화 실행으로 지침을 고친
            새 판을 만들어요
          </Text>
        ) : (
          <DataTable caption="지침 최적화" columns={COLUMNS}>
            {optimizations.map((optimization) => (
              <DataRow key={optimization.id}>
                <DataCell header className="align-top whitespace-nowrap">
                  <Text variant="caption" tabular>
                    {formatDateTime(optimization.requestedAt)}
                  </Text>
                  {optimization.requestedByUser && (
                    <Text variant="caption" tone="muted">
                      {personLabel(optimization.requestedByUser)}
                    </Text>
                  )}
                </DataCell>
                <DataCell className="align-top">
                  <OptimizationStatusBadge status={optimization.status} />
                </DataCell>
                <DataCell className="align-top">
                  <Text variant="caption" tabular>
                    {optimization.labelCount}개
                    {optimization.trainCount + optimization.holdoutCount > 0 &&
                      ` (학습 ${optimization.trainCount} · 확인 ${optimization.holdoutCount})`}
                  </Text>
                  {optimization.fewLabels && (
                    <Badge variant="outline" className="mt-1">
                      라벨이 적음
                    </Badge>
                  )}
                </DataCell>
                <DataCell className="align-top">
                  <Overall optimization={optimization} />
                </DataCell>
                <DataCell className="align-top">
                  {optimization.error || optimization.note ? (
                    <Text
                      variant="caption"
                      tone={optimization.error ? 'destructive' : 'muted'}
                      className="whitespace-pre-wrap break-words"
                    >
                      {optimization.error ?? optimization.note}
                    </Text>
                  ) : (
                    <Text variant="caption" tone="muted">
                      없음
                    </Text>
                  )}
                </DataCell>
                <DataCell className="align-top">
                  {optimization.candidateInstructionId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-pressed={compareId === optimization.id}
                      onClick={() =>
                        onCompare(
                          compareId === optimization.id
                            ? null
                            : optimization.id,
                        )
                      }
                    >
                      {compareId === optimization.id
                        ? '비교 닫기'
                        : '후보 비교'}
                    </Button>
                  )}
                </DataCell>
              </DataRow>
            ))}
          </DataTable>
        )}
      </Section>
      {compared && <Compare optimization={compared} versions={versions} />}
    </div>
  );
}

function Overall({ optimization }: { optimization: CollectionOptimization }) {
  const { baseline, candidate } = optimization;
  if (!baseline)
    return (
      <Text variant="caption" tone="muted">
        아직 재지 않았어요
      </Text>
    );
  const line = (
    name: string,
    before: FieldAccuracy | null,
    after: FieldAccuracy | null,
  ) =>
    before && (
      <Text variant="caption" tabular>
        {name} {percent(before.overall)}
        {after &&
          ` → ${percent(after.overall)} (${pointDelta(before.overall, after.overall)})`}
      </Text>
    );
  return (
    <div className="flex flex-col">
      {line('학습용', baseline.train, candidate?.train ?? null)}
      {line('확인용', baseline.holdout, candidate?.holdout ?? null)}
    </div>
  );
}

/** 후보 비교: 전후 칸별 일치율과 기준 판 ↔ 후보 판 본문의 줄 단위 비교, 적용 · 버리기 */
function Compare({
  optimization,
  versions,
}: {
  optimization: CollectionOptimization;
  versions: CollectionInstruction[];
}) {
  const base = versions.find((v) => v.id === optimization.baseInstructionId);
  const candidate = versions.find(
    (v) => v.id === optimization.candidateInstructionId,
  );
  return (
    <Section
      title={`후보 비교${candidate ? `: ${base ? `${base.version}판` : '기준 판'} → ${candidate.version}판` : ''}`}
      actions={
        candidate &&
        candidate.status === 'CANDIDATE' && (
          <>
            <ActivateInstruction instruction={candidate} size="default" />
            <DiscardInstruction instruction={candidate} size="default" />
          </>
        )
      }
    >
      {optimization.fewLabels && (
        <Text variant="caption" tone="amber" className="px-1">
          라벨이 적음: 라벨이 6개보다 적어 확인용으로 나누지 않고 모두
          학습용으로 쟀어요. 숫자를 그대로 믿기 어려워요
        </Text>
      )}
      {candidate && candidate.status !== 'CANDIDATE' && (
        <Text variant="caption" tone="muted" className="px-1">
          이 후보는 이미{' '}
          {candidate.status === 'ACTIVE'
            ? '적용 중'
            : candidate.status === 'DISCARDED'
              ? '버린 판'
              : '물러난 판'}
          이에요
        </Text>
      )}
      <AccuracyTable
        baseline={optimization.baseline}
        candidate={optimization.candidate}
      />
      <div className="flex flex-col gap-2">
        <Text variant="control" className="px-1">
          바뀐 지침
        </Text>
        {base && candidate ? (
          <DiffView
            before={base.body}
            after={candidate.body}
            label={`${base.version}판과 ${candidate.version}판의 차이`}
          />
        ) : (
          <Text variant="body" tone="muted" className="px-1">
            기준 판이나 후보 판을 이 범위의 판 목록에서 찾지 못했어요
          </Text>
        )}
      </div>
    </Section>
  );
}

function AccuracyTable({
  baseline,
  candidate,
}: {
  baseline: AccuracySplit | null;
  candidate: AccuracySplit | null;
}) {
  if (!baseline || !candidate)
    return (
      <Text variant="body" tone="muted" className="px-1">
        전후 일치율이 아직 없어요
      </Text>
    );
  const hasHoldout = baseline.holdout !== null && candidate.holdout !== null;
  const keys = [
    ...FIELDS.filter(
      (f) =>
        f in baseline.train.fields ||
        f in candidate.train.fields ||
        (baseline.holdout && f in baseline.holdout.fields),
    ),
    ...Object.keys({
      ...baseline.train.fields,
      ...candidate.train.fields,
    }).filter((k) => !FIELDS.some((f) => f === k)),
  ];
  const columns = [
    { label: '칸', className: 'whitespace-nowrap' },
    { label: '학습용 전', className: 'whitespace-nowrap text-right' },
    { label: '학습용 후', className: 'whitespace-nowrap text-right' },
    { label: '변화', className: 'whitespace-nowrap text-right' },
    ...(hasHoldout
      ? [
          { label: '확인용 전', className: 'whitespace-nowrap text-right' },
          { label: '확인용 후', className: 'whitespace-nowrap text-right' },
          { label: '변화(확인용)', className: 'whitespace-nowrap text-right' },
        ]
      : []),
  ];
  const cells = (
    before: FieldAccuracy | null,
    after: FieldAccuracy | null,
    key: string | null,
  ) => {
    const a = before && (key === null ? before.overall : before.fields[key]);
    const b = after && (key === null ? after.overall : after.fields[key]);
    return [
      a === undefined || a === null ? '없음' : percent(a),
      b === undefined || b === null ? '없음' : percent(b),
      a === undefined || a === null || b === undefined || b === null
        ? '없음'
        : pointDelta(a, b),
    ];
  };
  const row = (label: string, key: string | null, strong?: boolean) => (
    <DataRow key={key ?? 'overall'}>
      <DataCell header className={strong ? 'font-semibold' : undefined}>
        {label}
      </DataCell>
      {[
        ...cells(baseline.train, candidate.train, key),
        ...(hasHoldout ? cells(baseline.holdout, candidate.holdout, key) : []),
      ].map((value, i) => (
        <DataCell key={i} className="text-right tabular-nums">
          {value}
        </DataCell>
      ))}
    </DataRow>
  );
  return (
    <div className="flex flex-col gap-2">
      <DataTable caption="전후 칸별 일치율" columns={columns}>
        {row('전체', null, true)}
        {keys.map((key) => row(fieldLabel(key), key))}
      </DataTable>
      <Text variant="caption" tone="muted" className="px-1 tabular-nums">
        잰 라벨: 학습용 {baseline.train.count}개
        {hasHoldout
          ? ` · 확인용 ${baseline.holdout?.count ?? 0}개`
          : ' · 확인용 없음(라벨이 적음)'}
      </Text>
    </div>
  );
}

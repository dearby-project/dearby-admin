import { Badge, Skeleton, Text } from '@dearby/design-system';
import {
  differingFields,
  FIELDS,
  fieldLabel,
  fieldLines,
  ItemStatusBadge,
  personLabel,
  safeHref,
  type CollectedActivity,
  type CollectionItem,
} from '@/entities/collection';
import { DecideCollectionItem } from '@/features/decide-collection-item';
import { LabelEditor } from '@/features/label-collection-item';
import { formatDateTime } from '@/shared/lib';
import {
  Breadcrumbs,
  DataCell,
  DataRow,
  DataTable,
  DetailList,
  LoadError,
  PageHeader,
  Section,
} from '@/shared/ui';
import Link from 'next/link';

/** 수집 결과 상세 그리기(상태 없음) */
export function CollectionItemView({
  item,
  error,
  onRetry,
}: {
  item: CollectionItem | undefined;
  error: string | null;
  onRetry: () => void;
}) {
  if (!item)
    return (
      <>
        <PageHeader title="수집 결과" />
        {error ? (
          <LoadError message={error} onRetry={onRetry} />
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </div>
        )}
      </>
    );

  const sourceHref = safeHref(item.sourceUrl);
  return (
    <>
      <PageHeader
        title={item.name}
        actions={<DecideCollectionItem item={item} />}
      />
      <Breadcrumbs
        items={[
          { label: '수집', href: '/collection' },
          {
            label: item.programName ?? '시리즈',
            href: `/collection?view=items&programId=${item.programId}&status=ALL`,
          },
          { label: item.name },
        ]}
      />
      <div className="flex flex-col gap-6">
        <DetailList
          items={[
            {
              label: '시리즈',
              value: (
                <Link
                  href={`/programs/${item.programId}`}
                  className="hover:underline"
                >
                  {item.programName ?? '이름 없음'}
                </Link>
              ),
            },
            {
              label: '상태',
              value: (
                <span className="flex flex-wrap items-center gap-2">
                  <ItemStatusBadge status={item.status} />
                  <Badge variant="outline">
                    {item.kind === 'NEW' ? '새 기수' : '있는 활동 고침'}
                  </Badge>
                </span>
              ),
            },
            { label: '기수 키', value: item.roundKey ?? '없음' },
            {
              label: '출처',
              value: sourceHref ? (
                <a
                  href={sourceHref}
                  target="_blank"
                  rel="noreferrer"
                  className="break-all hover:underline"
                >
                  {item.sourceUrl}
                </a>
              ) : (
                <span className="break-all">{item.sourceUrl}</span>
              ),
            },
            {
              label: '근거 구절',
              value: item.evidenceQuote ? (
                <blockquote className="whitespace-pre-wrap border-l-2 border-border pl-3 text-muted-foreground">
                  {item.evidenceQuote}
                </blockquote>
              ) : (
                '없음'
              ),
            },
            {
              label: '근거 확인',
              value:
                item.evidenceVerified === false ? (
                  <Badge variant="destructive">
                    <span aria-hidden>! </span>근거 미확인
                  </Badge>
                ) : item.evidenceVerified === true ? (
                  '근거 구절이 받은 페이지에 있었어요'
                ) : (
                  '대조하지 않았어요'
                ),
            },
            {
              label: '이어진 활동',
              value: item.activityId ? (
                <Link
                  href={`/programs/${item.programId}/activities/${item.activityId}`}
                  className="hover:underline"
                >
                  활동 열기
                </Link>
              ) : (
                '아직 없어요'
              ),
            },
            {
              label: '같은 실수 보정',
              value:
                item.autoCorrectedFields.length === 0 ? (
                  '없음'
                ) : (
                  <span className="flex flex-wrap gap-1">
                    {item.autoCorrectedFields.map((field) => (
                      <Badge key={field} variant="outline">
                        {fieldLabel(field)}
                      </Badge>
                    ))}
                  </span>
                ),
            },
            { label: '수집한 때', value: formatDateTime(item.collectedAt) },
            {
              label: '결정',
              value: item.decidedAt
                ? `${formatDateTime(item.decidedAt)}${
                    item.decidedByUser
                      ? ` · ${personLabel(item.decidedByUser)}`
                      : ''
                  }`
                : '없음',
            },
            ...(item.error
              ? [
                  {
                    label: '반영 실패 이유',
                    value: (
                      <span className="whitespace-pre-wrap text-destructive">
                        {item.error}
                      </span>
                    ),
                  },
                ]
              : []),
          ]}
        />
        <Section title="원본과 반영할 값">
          <Text variant="caption" tone="muted" className="px-1">
            원본은 수집이 올린 값이고, 반영할 값은 같은 실수 보정과 정답 라벨이
            들어간 값이에요. 공개하면 반영할 값이 활동에 들어가요
          </Text>
          <FieldsTable
            collected={item.collected}
            effective={item.effective}
            autoCorrected={item.autoCorrectedFields}
          />
        </Section>
        <LabelEditor item={item} />
      </div>
    </>
  );
}

const COLUMNS = [
  { label: '칸', className: 'w-32' },
  { label: '원본', className: 'min-w-48' },
  { label: '반영할 값', className: 'min-w-48' },
];

function FieldsTable({
  collected,
  effective,
  autoCorrected,
}: {
  collected: CollectedActivity;
  effective: CollectedActivity;
  autoCorrected: string[];
}) {
  const different = differingFields(collected, effective, FIELDS);
  return (
    <DataTable caption="칸별 원본과 반영할 값" columns={COLUMNS}>
      {FIELDS.map((field) => (
        <DataRow key={field}>
          <DataCell header className="align-top whitespace-nowrap">
            {fieldLabel(field)}
            {different.includes(field) && (
              <Badge variant="mint" className="ml-2">
                {autoCorrected.includes(field) ? '보정함' : '다름'}
              </Badge>
            )}
          </DataCell>
          <DataCell className="align-top">
            <Lines lines={fieldLines(collected, field)} />
          </DataCell>
          <DataCell className="align-top">
            <Lines lines={fieldLines(effective, field)} />
          </DataCell>
        </DataRow>
      ))}
    </DataTable>
  );
}

function Lines({ lines }: { lines: string[] }) {
  if (lines.length === 0)
    return (
      <Text variant="caption" tone="muted">
        없음
      </Text>
    );
  return (
    <ul className="flex flex-col gap-1">
      {lines.map((line, i) => (
        <li key={i} className="whitespace-pre-wrap break-words">
          {line}
        </li>
      ))}
    </ul>
  );
}

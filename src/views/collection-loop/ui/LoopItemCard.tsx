'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { Badge, Button, Text, toast } from '@dearby/design-system';
import {
  collectionErrorMessage,
  correctionLines,
  differingFields,
  fieldLabel,
  fieldLines,
  FIELDS,
  ItemStatusBadge,
  personLabel,
  saveCollectionLabel,
  useRefreshCollection,
  VERDICT_LABELS,
  type CollectionItem,
  type CorrectionOutcome,
} from '@/entities/collection';
import { DecideCollectionItem } from '@/features/decide-collection-item';
import { LabelEditor } from '@/features/label-collection-item';
import { SectionError } from '@/shared/ui';

/** 결과 하나: 칸마다 수집한 값, 앞 결과와의 견줌, 맞음 · 정답 적기 */
export function LoopItemCard({ item }: { item: CollectionItem }) {
  const id = useId();
  const refresh = useRefreshCollection();
  const [editing, setEditing] = useState(false);
  const mark = useMutation({
    mutationFn: () =>
      saveCollectionLabel(item.id, {
        correct: item.effective,
        markedCorrect: true,
        comment: item.label?.comment ?? null,
      }),
    onSuccess: async () => {
      await refresh();
      toast('"맞음"으로 남겼어요');
    },
  });
  const label = item.label;
  const reviewable = ['PENDING', 'APPLIED', 'UNCHANGED'].includes(item.status);
  const confirmed =
    label?.verdict === 'CORRECT' || label?.verdict === 'CORRECTED';
  const different = differingFields(item.collected, item.effective, FIELDS);
  const comparison = item.comparison;
  const outcomeOf = (field: string) =>
    comparison?.corrections.find((c) => c.field === field);
  const changed = comparison?.changedFields ?? [];

  return (
    <article
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-4 rounded-lg border border-border p-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Text as="h3" id={`${id}-title`} variant="control">
          <Link
            href={`/collection/items/${item.id}`}
            className="break-words hover:underline"
          >
            {item.name}
          </Link>
        </Text>
        <ItemStatusBadge status={item.status} />
        <Badge variant="outline">
          {item.kind === 'NEW' ? '새 기수' : '있는 활동 고침'}
        </Badge>
        {item.evidenceVerified === false && (
          <Badge variant="destructive">
            <span aria-hidden>! </span>근거 미확인
          </Badge>
        )}
        {label ? (
          <Badge variant="mint">
            <span aria-hidden>✓ </span>
            {VERDICT_LABELS[label.verdict]}
            {label.labelledByUser && ` · ${personLabel(label.labelledByUser)}`}
          </Badge>
        ) : reviewable ? (
          <Badge variant="outline">확인 전</Badge>
        ) : null}
      </div>

      {comparison && (
        <div className="flex flex-col gap-2 rounded-md bg-muted px-3 py-3">
          <Text variant="body" className="font-semibold">
            앞 결과와 견줘 봤어요
          </Text>
          {comparison.previousItemId && (
            <Text variant="body">
              {changed.length === 0
                ? '앞 결과와 바뀐 칸이 없어요'
                : `앞 결과와 바뀐 칸: ${changed.map(fieldLabel).join(', ')}`}
            </Text>
          )}
          {comparison.corrections.length > 0 && (
            <ul className="flex flex-col gap-1">
              {comparison.corrections.map((c) => (
                <li key={c.field}>
                  <Outcome outcome={c} item={item} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-96 text-left text-body">
          <caption className="sr-only">{`${item.name}의 칸별 수집한 값`}</caption>
          <thead>
            <tr className="border-b border-border text-caption text-muted-foreground">
              <th scope="col" className="w-32 px-2 py-1 font-normal">
                칸
              </th>
              <th scope="col" className="px-2 py-1 font-normal">
                수집한 값
              </th>
            </tr>
          </thead>
          <tbody>
            {FIELDS.map((field) => {
              const lines = fieldLines(item.collected, field);
              const outcome = outcomeOf(field);
              return (
                <tr
                  key={field}
                  className="border-b border-border align-top last:border-0"
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap px-2 py-2 font-normal"
                  >
                    {fieldLabel(field)}
                    {changed.includes(field) && (
                      <Badge variant="outline" className="ml-2">
                        앞과 다름
                      </Badge>
                    )}
                    {outcome && (
                      <Badge
                        variant={outcome.fixed ? 'mint' : 'destructive'}
                        className="ml-2"
                      >
                        {outcome.fixed
                          ? '이번에 맞음'
                          : outcome.autoCorrected
                            ? '보정함'
                            : '아직 틀림'}
                      </Badge>
                    )}
                  </th>
                  <td className="px-2 py-2">
                    {lines.length === 0 ? (
                      <Text variant="caption" tone="muted">
                        없음
                      </Text>
                    ) : (
                      <ul className="flex flex-col gap-1">
                        {lines.map((line, i) => (
                          <li
                            key={i}
                            className="whitespace-pre-wrap break-words"
                          >
                            {line}
                          </li>
                        ))}
                      </ul>
                    )}
                    {different.includes(field) && (
                      <ul className="mt-1 flex flex-col gap-1 border-l-2 border-border pl-2">
                        <li className="text-caption text-muted-foreground">
                          반영할 값(보정 · 정답 반영)
                        </li>
                        {fieldLines(item.effective, field).map((line, i) => (
                          <li
                            key={i}
                            className="whitespace-pre-wrap break-words"
                          >
                            {line}
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {reviewable && !confirmed && (
          <Button
            type="button"
            variant="mint"
            size="sm"
            disabled={mark.isPending}
            aria-label={`${item.name} 맞음`}
            onClick={() => {
              mark.reset();
              mark.mutate();
            }}
          >
            {mark.isPending ? '남기는 중' : '맞음'}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={editing}
          aria-controls={`${id}-editor`}
          onClick={() => setEditing((v) => !v)}
        >
          {editing
            ? '정답 적기 접기'
            : label?.verdict === 'CORRECTED'
              ? '정답 고치기'
              : '틀린 칸 정답 적기'}
        </Button>
        <DecideCollectionItem item={item} />
      </div>
      <SectionError
        message={
          mark.isError
            ? collectionErrorMessage(mark.error, '다시 시도해 주세요')
            : null
        }
      />
      {editing && (
        <div id={`${id}-editor`}>
          <LabelEditor item={item} />
        </div>
      )}
    </article>
  );
}

/** 앞서 정답을 남긴 칸이 이번에 어땠는지: 아이콘과 글을 함께 */
function Outcome({
  outcome,
  item,
}: {
  outcome: CorrectionOutcome;
  item: CollectionItem;
}) {
  const name = fieldLabel(outcome.field);
  const join = (lines: string[]) => (lines.length ? lines.join(' / ') : '없음');
  if (outcome.fixed)
    return (
      <Text variant="body">
        <span aria-hidden>✓ </span>
        {name}: 이번에 맞음 (지침으로 정답을 찾았어요)
      </Text>
    );
  const collected = join(
    correctionLines(item.collected, outcome.field, outcome.collected),
  );
  const correct = join(
    correctionLines(item.collected, outcome.field, outcome.correct),
  );
  return (
    <Text variant="body" className="break-words">
      <span aria-hidden>{outcome.autoCorrected ? '△ ' : '✕ '}</span>
      {name}:{' '}
      {outcome.autoCorrected ? '틀렸지만 지난 정답으로 보정함' : '아직 틀림'}
      <span className="block text-caption text-muted-foreground">
        수집한 값 {collected} · 정답 {correct}
      </span>
    </Text>
  );
}

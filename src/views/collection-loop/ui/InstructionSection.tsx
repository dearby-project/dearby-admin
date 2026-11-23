import Link from 'next/link';
import { Badge, Button, Skeleton, Text } from '@dearby/design-system';
import {
  INSTRUCTION_SOURCE_LABELS,
  personLabel,
  useInstructionHistory,
  type CollectionLoop,
} from '@/entities/collection';
import { ActivateInstruction } from '@/features/manage-instruction';
import { formatDateTime } from '@/shared/lib';
import { DiffView, LoadError, Section } from '@/shared/ui';

/** 지금 적용 중인 시리즈 지침 판: 글 · 앞 판과의 차이 · 되돌리기 · 지침 화면으로 */
export function InstructionSection({ loop }: { loop: CollectionLoop }) {
  const current = loop.programInstruction;
  const history = useInstructionHistory('PROGRAM', loop.programId);
  const base = current?.baseId
    ? history.data?.versions.find((v) => v.id === current.baseId)
    : undefined;
  return (
    <Section
      title="적용 중인 시리즈 지침"
      actions={
        <Button asChild variant="outline" size="sm">
          <Link
            href={`/collection/instructions?scope=PROGRAM&programId=${loop.programId}`}
          >
            지침 화면에서 열기
          </Link>
        </Button>
      }
    >
      {!current ? (
        <Text variant="body" tone="muted" className="px-1">
          이 시리즈만의 지침이 아직 없어요. 방법 알아내기가 끝나면 새 판이
          생겨요
        </Text>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="mint">{current.version}판 적용 중</Badge>
            <Badge variant="outline">
              {INSTRUCTION_SOURCE_LABELS[current.source]}
            </Badge>
            <Text variant="caption" tone="muted" tabular>
              {formatDateTime(current.activatedAt ?? current.createdAt)}
              {current.createdByUser &&
                ` · ${personLabel(current.createdByUser)}`}
            </Text>
          </div>
          {current.note && (
            <Text variant="body" className="break-words">
              {current.note}
            </Text>
          )}
          <details>
            <summary className="cursor-pointer rounded-md text-body outline-none focus-visible:ring-2 focus-visible:ring-ring">
              지침 글 보기
            </summary>
            <pre
              tabIndex={0}
              aria-label={`${current.version}판 지침 글`}
              className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border p-3 text-caption"
            >
              {current.body}
            </pre>
          </details>
          {history.isError ? (
            <LoadError
              message="앞 판을 불러오지 못했어요"
              onRetry={() => void history.refetch()}
            />
          ) : current.baseId && !history.data ? (
            <Skeleton className="h-6 w-full" />
          ) : base ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Text variant="body" className="font-semibold">
                  앞 판({base.version}판)과의 차이
                </Text>
                {base.status === 'RETIRED' && (
                  <ActivateInstruction instruction={base} />
                )}
              </div>
              <DiffView
                before={base.body}
                after={current.body}
                label={`${base.version}판과 ${current.version}판의 차이`}
              />
            </div>
          ) : (
            <Text variant="caption" tone="muted" className="px-1">
              앞 판이 없는 첫 판이에요
            </Text>
          )}
        </div>
      )}
    </Section>
  );
}
